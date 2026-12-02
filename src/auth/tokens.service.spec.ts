import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { describe, expect, it } from 'vitest';
import { TokensService } from './tokens.service.js';

describe('TokensService', () => {
  const jwt = new JwtService({
    secret: 'test-secret',
    signOptions: { expiresIn: 900 },
  });
  const config = new ConfigService({ REFRESH_TOKEN_TTL_DAYS: '30' });
  const service = new TokensService(jwt, config);

  it('подписывает access-токен, который проходит проверку', async () => {
    const token = await service.signAccess('user-1');

    await expect(service.verifyAccess(token)).resolves.toMatchObject({
      sub: 'user-1',
    });
  });

  it('отклоняет токен, подписанный другим секретом', async () => {
    const foreign = await new JwtService({ secret: 'other' }).signAsync({
      sub: 'user-1',
    });

    await expect(service.verifyAccess(foreign)).rejects.toThrow();
  });

  it('генерирует уникальные refresh-токены и стабильно их хеширует', () => {
    const a = service.generateRefresh();
    const b = service.generateRefresh();

    expect(a).not.toBe(b);
    expect(service.hashRefresh(a)).toBe(service.hashRefresh(a));
    expect(service.hashRefresh(a)).not.toBe(a);
  });
});
