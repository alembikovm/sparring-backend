import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { PasswordService } from '../src/auth/password.service.js';
import { Database } from '../src/database/database.js';
import { EmbeddingsService } from '../src/embeddings/embeddings.service.js';
import { createMockDatabase, sentQuery } from './utils/mock-database.js';
import { createMockEmbeddings } from './utils/mock-embeddings.js';

describe('Auth (e2e)', () => {
  let app: INestApplication<App>;
  let mock: ReturnType<typeof createMockDatabase>;
  let passwords: {
    hash: ReturnType<typeof vi.fn>;
    verify: ReturnType<typeof vi.fn>;
  };

  const userId = '11111111-1111-4111-8111-111111111111';
  const tokenPair = {
    accessToken: expect.any(String),
    refreshToken: expect.any(String),
  };

  beforeEach(async () => {
    mock = createMockDatabase();
    passwords = {
      hash: vi.fn().mockResolvedValue('argon-hash'),
      verify: vi.fn().mockResolvedValue(true),
    };
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(Database)
      .useValue(mock.db)
      .overrideProvider(EmbeddingsService)
      .useValue(createMockEmbeddings())
      .overrideProvider(PasswordService)
      .useValue(passwords)
      .compile();
    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  describe('POST /auth/register', () => {
    const body = {
      email: '  Me@Test.dev ',
      name: 'Marat',
      password: 'password123',
    };

    it('создаёт пользователя и возвращает пару токенов', async () => {
      mock.executeQuery.mockResolvedValueOnce({ rows: [{ id: userId }] });

      const res = await request(app.getHttpServer())
        .post('/auth/register')
        .send(body)
        .expect(201);

      expect(res.body).toEqual(tokenPair);
      expect(sentQuery(mock.executeQuery, 0).parameters).toContain(
        'me@test.dev',
      );
    });

    it('отвечает 409, если email занят', async () => {
      mock.executeQuery.mockRejectedValueOnce({ code: '23505' });

      await request(app.getHttpServer())
        .post('/auth/register')
        .send(body)
        .expect(409);
    });

    it.each([
      ['короткий пароль', { ...body, password: 'short' }],
      ['невалидный email', { ...body, email: 'not-an-email' }],
      ['нет имени', { email: body.email, password: body.password }],
      ['лишнее поле', { ...body, role: 'admin' }],
    ])('отвечает 400: %s', async (_, payload) => {
      await request(app.getHttpServer())
        .post('/auth/register')
        .send(payload)
        .expect(400);

      expect(mock.executeQuery).not.toHaveBeenCalled();
    });
  });

  describe('POST /auth/login', () => {
    const body = { email: 'me@test.dev', password: 'password123' };

    it('отвечает 200 и парой токенов', async () => {
      mock.executeQuery.mockResolvedValueOnce({
        rows: [{ id: userId, password_hash: 'argon-hash' }],
      });

      const res = await request(app.getHttpServer())
        .post('/auth/login')
        .send(body)
        .expect(200);

      expect(res.body).toEqual(tokenPair);
    });

    it('отвечает 401 на неверный пароль', async () => {
      mock.executeQuery.mockResolvedValueOnce({
        rows: [{ id: userId, password_hash: 'argon-hash' }],
      });
      passwords.verify.mockResolvedValueOnce(false);

      await request(app.getHttpServer())
        .post('/auth/login')
        .send(body)
        .expect(401);
    });
  });

  describe('POST /auth/refresh', () => {
    it('отвечает 200 и новой парой токенов', async () => {
      mock.executeQuery.mockResolvedValueOnce({ rows: [{ user_id: userId }] });

      const res = await request(app.getHttpServer())
        .post('/auth/refresh')
        .send({ refreshToken: 'old-token' })
        .expect(200);

      expect(res.body).toEqual(tokenPair);
      expect(res.body.refreshToken).not.toBe('old-token');
    });

    it('отвечает 401 на использованный токен', async () => {
      await request(app.getHttpServer())
        .post('/auth/refresh')
        .send({ refreshToken: 'used-token' })
        .expect(401);
    });

    it('отвечает 400 без токена', async () => {
      await request(app.getHttpServer())
        .post('/auth/refresh')
        .send({})
        .expect(400);
    });
  });

  describe('POST /auth/logout', () => {
    it('отвечает 204 и отзывает токен', async () => {
      await request(app.getHttpServer())
        .post('/auth/logout')
        .send({ refreshToken: 'some-token' })
        .expect(204);

      expect(sentQuery(mock.executeQuery, 0).sql).toContain(
        'update "refresh_tokens"',
      );
    });
  });
});
