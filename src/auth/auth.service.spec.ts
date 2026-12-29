import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import {
  createMockDatabase,
  sentQuery,
} from '../../test/utils/mock-database.js';
import { Database } from '../database/database.js';
import { AuthService } from './auth.service.js';
import { PasswordService } from './password.service.js';
import { TokensService } from './tokens.service.js';

describe('AuthService', () => {
  let service: AuthService;
  let mock: ReturnType<typeof createMockDatabase>;
  let tokens: TokensService;
  let passwords: {
    hash: ReturnType<typeof vi.fn>;
    verify: ReturnType<typeof vi.fn>;
  };

  const userId = '11111111-1111-4111-8111-111111111111';

  beforeEach(async () => {
    mock = createMockDatabase();
    passwords = {
      hash: vi.fn().mockResolvedValue('argon-hash'),
      verify: vi.fn().mockResolvedValue(true),
    };
    tokens = new TokensService(
      new JwtService({
        secret: 'test-secret',
        signOptions: { expiresIn: 900 },
      }),
      new ConfigService({ REFRESH_TOKEN_TTL_DAYS: '30' }),
    );
    const module = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: Database, useValue: mock.db },
        { provide: PasswordService, useValue: passwords },
        { provide: TokensService, useValue: tokens },
      ],
    }).compile();
    service = module.get(AuthService);
  });

  describe('register', () => {
    const dto = {
      email: 'me@test.dev',
      name: 'Marat',
      password: 'password123',
    };

    it('сохраняет хеш пароля и выдаёт пару токенов', async () => {
      mock.executeQuery.mockResolvedValueOnce({
        rows: [{ id: userId }],
        numAffectedRows: 1n,
      });

      const result = await service.register(dto);

      const insertUser = sentQuery(mock.executeQuery, 0);
      expect(insertUser.sql).toContain('insert into "users"');
      expect(insertUser.parameters).toContain('argon-hash');
      expect(insertUser.parameters).not.toContain('password123');
      expect(sentQuery(mock.executeQuery, 1).sql).toContain(
        'insert into "refresh_tokens"',
      );
      await expect(
        tokens.verifyAccess(result.accessToken),
      ).resolves.toMatchObject({
        sub: userId,
      });
    });

    it('отвечает 409, если email занят', async () => {
      mock.executeQuery.mockRejectedValueOnce({ code: '23505' });

      await expect(service.register(dto)).rejects.toBeInstanceOf(
        ConflictException,
      );
      expect(mock.executeQuery).toHaveBeenCalledTimes(1);
    });
  });

  describe('login', () => {
    const dto = { email: 'me@test.dev', password: 'password123' };

    const loginError = (body: typeof dto) =>
      service.login(body).then(
        () => {
          throw new Error('login не отклонил запрос');
        },
        (e: Error) => e,
      );

    it('выдаёт токены при верном пароле', async () => {
      mock.executeQuery.mockResolvedValueOnce({
        rows: [{ id: userId, password_hash: 'argon-hash' }],
      });

      const result = await service.login(dto);

      expect(passwords.verify).toHaveBeenCalledWith(
        'argon-hash',
        'password123',
      );
      expect(result.refreshToken).toEqual(expect.any(String));
    });

    it('отвечает одинаковой 401 для неизвестного email и неверного пароля', async () => {
      const unknownEmail = await loginError(dto);

      mock.executeQuery.mockResolvedValueOnce({
        rows: [{ id: userId, password_hash: 'argon-hash' }],
      });
      passwords.verify.mockResolvedValueOnce(false);
      const wrongPassword = await loginError(dto);

      expect(unknownEmail).toBeInstanceOf(UnauthorizedException);
      expect(wrongPassword).toBeInstanceOf(UnauthorizedException);
      expect(wrongPassword.message).toBe(unknownEmail.message);
    });
  });

  describe('refresh', () => {
    it('атомарно отзывает старый токен и выдаёт новую пару', async () => {
      mock.executeQuery.mockResolvedValueOnce({
        rows: [{ user_id: userId }],
        numAffectedRows: 1n,
      });

      const result = await service.refresh('old-token');

      const update = sentQuery(mock.executeQuery, 0);
      expect(update.sql).toContain('update "refresh_tokens"');
      expect(update.sql).toContain('"revoked_at" is null');
      expect(update.sql).toContain('"expires_at" >');
      expect(update.parameters).toContain(tokens.hashRefresh('old-token'));
      expect(update.parameters).not.toContain('old-token');
      expect(sentQuery(mock.executeQuery, 1).sql).toContain(
        'insert into "refresh_tokens"',
      );
      expect(result.refreshToken).not.toBe('old-token');
    });

    it('отвечает 401, если токен уже использован или истёк', async () => {
      await expect(service.refresh('used')).rejects.toBeInstanceOf(
        UnauthorizedException,
      );
      expect(mock.executeQuery).toHaveBeenCalledTimes(1);
    });
  });

  describe('logout', () => {
    it('отзывает токен по хешу', async () => {
      await service.logout('some-token');

      const update = sentQuery(mock.executeQuery, 0);
      expect(update.sql).toContain('update "refresh_tokens"');
      expect(update.sql).toContain('"revoked_at" is null');
      expect(update.parameters).toContain(tokens.hashRefresh('some-token'));
    });
  });
});
