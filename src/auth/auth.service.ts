import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Database } from '../database/database.js';
import type { LoginDto } from './dto/login.dto.js';
import type { RegisterDto } from './dto/register.dto.js';
import { PasswordService } from './password.service.js';
import { TokensService } from './tokens.service.js';

const UNIQUE_VIOLATION = '23505';

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly db: Database,
    private readonly passwords: PasswordService,
    private readonly tokens: TokensService,
  ) {}

  async register(dto: RegisterDto): Promise<AuthTokens> {
    const passwordHash = await this.passwords.hash(dto.password);

    let userId: string;
    try {
      const user = await this.db
        .insertInto('users')
        .values({ email: dto.email, name: dto.name, passwordHash })
        .returning('id')
        .executeTakeFirstOrThrow();
      userId = user.id;
    } catch (e) {
      if ((e as { code?: string }).code === UNIQUE_VIOLATION) {
        throw new ConflictException('Email уже занят');
      }
      throw e;
    }

    return this.issueTokens(userId);
  }

  async login(dto: LoginDto): Promise<AuthTokens> {
    const user = await this.db
      .selectFrom('users')
      .select(['id', 'passwordHash'])
      .where('email', '=', dto.email)
      .executeTakeFirst();

    if (
      !user?.passwordHash ||
      !(await this.passwords.verify(user.passwordHash, dto.password))
    ) {
      throw new UnauthorizedException('Неверный email или пароль');
    }

    return this.issueTokens(user.id);
  }

  async refresh(refreshToken: string): Promise<AuthTokens> {
    const revoked = await this.db
      .updateTable('refreshTokens')
      .set({ revokedAt: new Date() })
      .where('tokenHash', '=', this.tokens.hashRefresh(refreshToken))
      .where('revokedAt', 'is', null)
      .where('expiresAt', '>', new Date())
      .returning('userId')
      .executeTakeFirst();

    if (!revoked) {
      throw new UnauthorizedException('Refresh-токен недействителен');
    }

    return this.issueTokens(revoked.userId);
  }

  async logout(refreshToken: string): Promise<void> {
    await this.db
      .updateTable('refreshTokens')
      .set({ revokedAt: new Date() })
      .where('tokenHash', '=', this.tokens.hashRefresh(refreshToken))
      .where('revokedAt', 'is', null)
      .execute();
  }

  private async issueTokens(userId: string): Promise<AuthTokens> {
    const refreshToken = this.tokens.generateRefresh();

    await this.db
      .insertInto('refreshTokens')
      .values({
        userId,
        tokenHash: this.tokens.hashRefresh(refreshToken),
        expiresAt: this.tokens.refreshExpiresAt(),
      })
      .execute();

    const accessToken = await this.tokens.signAccess(userId);
    return { accessToken, refreshToken };
  }
}
