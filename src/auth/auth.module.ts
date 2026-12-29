import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PasswordService } from './password.service.js';
import { TokensService } from './tokens.service.js';
import { AuthService } from './auth.service.js';
import { AuthController } from './auth.controller.js';

@Module({
  imports: [
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>('JWT_ACCESS_SECRET'),
        signOptions: {
          expiresIn: Number(config.getOrThrow('JWT_ACCESS_TTL_SECONDS')),
        },
      }),
    }),
  ],
  providers: [PasswordService, TokensService, AuthService],
  exports: [PasswordService, TokensService],
  controllers: [AuthController],
})
export class AuthModule {}
