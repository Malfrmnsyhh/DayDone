import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { normalizeTagSlug } from '@daydone/shared';
import { fromDbDate, getMonthDateRange, toDbDate } from '../src/common/date.js';
import { Prisma, PrismaClient } from '../src/generated/prisma/client.js';
import { SeedArgsError, parseSeedArgs } from './dummy-logs.js';
import { planSeed, tagIdsForEntry } from './seed-dummy-logs.plan.js';

/**
 * Seeder logbook dummy (teks saja) untuk satu akun yang SUDAH ada.
 *
 *   pnpm --filter api seed:dummy -- --email=<email> [--months=2026-09,2026-10,2026-11] [--dry-run]
 *
 * Non-destruktif & idempotent: tidak pernah menghapus/menimpa logbook yang ada,
 * tidak membuat lampiran, dan tidak memanggil Google Drive.
 */

if (process.env.NODE_ENV === 'production') {
  console.error('Seed dilarang dijalankan di lingkungan production!');
  process.exit(1);
}

function todayLocal(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

function describeTarget(connectionString: string): string {
  try {
    const url = new URL(connectionString);
    return `${url.hostname}:${url.port || '5432'}${url.pathname}`;
  } catch {
    return '(tidak dapat dibaca)';
  }
}

function parseArgsOrExit() {
  try {
    return parseSeedArgs(process.argv.slice(2));
  } catch (error) {
    if (!(error instanceof SeedArgsError)) throw error;
    console.error(`\u2716 ${error.message}`);
    console.error(
      'Contoh: pnpm --filter api seed:dummy -- --email=saya@gmail.com --dry-run',
    );
    process.exit(1);
  }
}

async function main() {
  const args = parseArgsOrExit();
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    console.error('DATABASE_URL belum diatur di environment!');
    process.exit(1);
  }

  console.log(`Database tujuan : ${describeTarget(connectionString)}`);
  console.log(`Akun            : ${args.email}`);
  console.log(`Bulan           : ${args.months.join(', ')}`);
  console.log(`Mode            : ${args.dryRun ? 'DRY-RUN (tanpa menulis)' : 'TULIS'}\n`);

  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

  try {
    const user = await prisma.user.findUnique({
      where: { email: args.email },
      select: { id: true },
    });
    if (!user) {
      console.error(
        `\u2716 User dengan email "${args.email}" tidak ditemukan di database. ` +
          'Login sekali dengan akun itu terlebih dahulu, lalu jalankan ulang.',
      );
      process.exit(1);
    }

    const sorted = [...args.months].sort();
    const range = {
      gte: getMonthDateRange(sorted[0]).start,
      lt: getMonthDateRange(sorted[sorted.length - 1]).end,
    };
    const [existing, userTags] = await Promise.all([
      prisma.logEntry.findMany({
        where: { userId: user.id, date: range },
        select: { date: true },
      }),
      prisma.tag.findMany({
        where: { userId: user.id },
        select: { id: true, name: true, slug: true, keywords: true },
      }),
    ]);

    const plan = planSeed({
      months: args.months,
      existingDates: new Set(existing.map((row) => fromDbDate(row.date))),
      userTags,
      today: todayLocal(),
    });

    console.log(`Logbook terisi (dilewati)    : ${plan.skippedExisting}`);
    console.log(`Hari belum terjadi (dilewati): ${plan.skippedFuture}`);
    console.log(`Logbook baru yang dibuat     : ${plan.entries.length}`);
    console.log(
      `Tag starter baru             : ${plan.startersToCreate.length}` +
        (plan.startersToCreate.length
          ? ` (${plan.startersToCreate.map((t) => t.name).join(', ')})`
          : ''),
    );

    if (args.dryRun) {
      const nameById = new Map(plan.candidates.map((t) => [t.id, t.name]));
      console.log('\nContoh 3 entri pertama:');
      for (const entry of plan.entries.slice(0, 3)) {
        const names = tagIdsForEntry(entry, plan.candidates).map((id) => nameById.get(id));
        console.log(`  ${entry.date} [${names.join(', ') || '-'}] ${entry.description.slice(0, 90)}...`);
      }
      console.log('\nDRY-RUN selesai: tidak ada data yang ditulis.');
      return;
    }

    // Tag starter: upsert tanpa menimpa tag yang sudah dikustomisasi user.
    const realIds = new Map<string, string>();
    for (const tag of plan.startersToCreate) {
      const slug = normalizeTagSlug(tag.name);
      const row = await prisma.tag.upsert({
        where: { userId_slug: { userId: user.id, slug } },
        update: {},
        create: { userId: user.id, name: tag.name, slug, color: tag.color, keywords: tag.keywords },
        select: { id: true },
      });
      realIds.set(`new:${slug}`, row.id);
    }
    const candidates = plan.candidates.map((t) => ({ ...t, id: realIds.get(t.id) ?? t.id }));

    let created = 0;
    let raced = 0;
    for (const entry of plan.entries) {
      const tagIds = tagIdsForEntry(entry, candidates);
      try {
        await prisma.logEntry.create({
          data: {
            userId: user.id,
            date: toDbDate(entry.date),
            description: entry.description,
            createdAt: entry.createdAt,
            ...(tagIds.length > 0 && { tags: { create: tagIds.map((tagId) => ({ tagId })) } }),
          },
        });
        created++;
      } catch (error) {
        // Tanggal terisi di sela query dan tulis: lewati, jangan menimpa.
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
          raced++;
        } else {
          throw error;
        }
      }
    }

    console.log(`\n\u2714 Selesai: ${created} logbook dibuat, ${raced} dilewati (sudah terisi).`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error('Seeder gagal:', error);
  process.exit(1);
});
