-- CreateTable
CREATE TABLE "tags" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "color" TEXT NOT NULL,
    "keywords" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tags_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "log_entry_tags" (
    "logEntryId" UUID NOT NULL,
    "tagId" UUID NOT NULL,

    CONSTRAINT "log_entry_tags_pkey" PRIMARY KEY ("logEntryId","tagId")
);

-- CreateIndex
CREATE UNIQUE INDEX "tags_userId_slug_key" ON "tags"("userId", "slug");

-- CreateIndex
CREATE INDEX "log_entry_tags_tagId_idx" ON "log_entry_tags"("tagId");

-- AddForeignKey
ALTER TABLE "tags" ADD CONSTRAINT "tags_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "log_entry_tags" ADD CONSTRAINT "log_entry_tags_logEntryId_fkey" FOREIGN KEY ("logEntryId") REFERENCES "log_entries"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "log_entry_tags" ADD CONSTRAINT "log_entry_tags_tagId_fkey" FOREIGN KEY ("tagId") REFERENCES "tags"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Aktifkan Row Level Security (RLS) pada tabel baru, sama seperti migrasi enable_rls.
-- Tanpa policy, akses langsung lewat Supabase PostgREST (anon key) diblokir sepenuhnya.
-- Prisma tetap dapat mengakses data karena terhubung sebagai role postgres (table owner).
ALTER TABLE "tags" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "log_entry_tags" ENABLE ROW LEVEL SECURITY;