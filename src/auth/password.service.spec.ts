import { describe, expect, it } from 'vitest';
import { PasswordService } from './password.service.js';

describe('PasswordService', () => {
  const service = new PasswordService();

  it('хеширует пароль и проверяет его', async () => {
    const hash = await service.hash('s3cret-pass');

    expect(hash).not.toBe('s3cret-pass');
    expect(hash.startsWith('$argon2id$')).toBe(true);
    await expect(service.verify(hash, 's3cret-pass')).resolves.toBe(true);
    await expect(service.verify(hash, 'wrong')).resolves.toBe(false);
  });

  it('даёт разные хеши для одного пароля', async () => {
    const [a, b] = await Promise.all([
      service.hash('same'),
      service.hash('same'),
    ]);

    expect(a).not.toBe(b);
  });
});
