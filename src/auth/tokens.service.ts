import { createHash, randomBytes } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';

export interface AccessPayload {
  sub: string;
}

@Injectable()
export class TokensService {
  private readonly refreshTtlDays: number;

  constructor(
    private readonly jwt: JwtService,
    config: ConfigService,
  ) {
    this.refreshTtlDays = Number(config.getOrThrow('REFRESH_TOKEN_TTL_DAYS'));
  }

  signAccess(userId: string): Promise<string> {
    return this.jwt.signAsync({ sub: userId } satisfies AccessPayload);
  }

  verifyAccess(token: string): Promise<AccessPayload> {
    return this.jwt.verifyAsync<AccessPayload>(token);
  }

  generateRefresh(): string {
    return randomBytes(32).toString('base64url');
  }

  hashRefresh(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  refreshExpiresAt(): Date {
    return new Date(Date.now() + this.refreshTtlDays * 24 * 60 * 60 * 1000);
  }
}
