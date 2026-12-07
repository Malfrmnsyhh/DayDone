import {
  type INestApplication,
  StandardSchemaValidationPipe,
} from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { FakeGoogleOAuthService } from '../src/auth/google/fake-google-oauth.service.js';
import { GOOGLE_OAUTH_SERVICE } from '../src/auth/google/google-oauth.interface.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { InMemoryStorageProvider } from '../src/storage/in-memory-storage.provider.js';
import { STORAGE_PROVIDER } from '../src/storage/storage.interface.js';
import { assertLocalDatabaseOnly } from './db-safety-guard.js';

export interface TagsE2eContext {
  app: INestApplication<App>;
  prisma: PrismaService;
  tokenA: string;
  tokenB: string;
  api: () => ReturnType<typeof request>;
  authed: (token: string) => { Authorization: string };
  createTag: (token: string, body: Record<string, unknown>) => request.Test;
  clean: () => Promise<void>;
  close: () => Promise<void>;
}

/** Menyiapkan aplikasi + 2 user (A, B) di database test lokal. */
export async function setupTagsE2e(): Promise<TagsE2eContext> {
  assertLocalDatabaseOnly(process.env.DATABASE_URL!, process.env.DIRECT_URL);

  const moduleFixture: TestingModule = await Test.createTestingModule({
    imports: [AppModule],
  })
    .overrideProvider(GOOGLE_OAUTH_SERVICE)
    .useValue(new FakeGoogleOAuthService())
    .overrideProvider(STORAGE_PROVIDER)
    .useValue(new InMemoryStorageProvider())
    .compile();

  const app = moduleFixture.createNestApplication<INestApplication<App>>();
  app.setGlobalPrefix('api/v1');
  app.use(cookieParser());
  app.useGlobalPipes(new StandardSchemaValidationPipe());
  await app.init();

  const prisma = app.get<PrismaService>(PrismaService);
  const api = () => request(app.getHttpServer());
  const authed = (token: string) => ({ Authorization: `Bearer ${token}` });

  const clean = async () => {
    await prisma.logEntryTag.deleteMany();
    await prisma.tag.deleteMany();
    await prisma.attachment.deleteMany();
    await prisma.logEntry.deleteMany();
    await prisma.session.deleteMany();
    await prisma.user.deleteMany();
  };

  await clean();
  const loginA = await api()
    .post('/api/v1/auth/google')
    .send({ code: 'code-dev-a', platform: 'MOBILE' });
  const loginB = await api()
    .post('/api/v1/auth/google')
    .send({ code: 'code-dev-b', platform: 'MOBILE' });

  return {
    app,
    prisma,
    tokenA: loginA.body.accessToken,
    tokenB: loginB.body.accessToken,
    api,
    authed,
    createTag: (token, body) =>
      api().post('/api/v1/tags').set(authed(token)).send(body),
    clean,
    close: async () => {
      await clean();
      await app.close();
    },
  };
}
