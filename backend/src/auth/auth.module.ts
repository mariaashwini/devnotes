import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import type { EnvironmentVariables } from '../config/env.validation.js';
import { UsersModule } from '../users/users.module.js';
import { AuthController } from './auth.controller.js';
import { AuthGuard } from './auth.guard.js';
import { AuthService } from './auth.service.js';

/**
 * Turns JWT_EXPIRES_IN, e.g. "1h", into seconds (3600). Env validation has
 * already checked the form: a number followed by s, m, h or d.
 */
function toSeconds(duration: string): number {
  const amount = Number(duration.slice(0, -1)); // "90m" -> 90
  const unit = duration.slice(-1); // "90m" -> "m"

  if (unit === 's') {
    return amount;
  } else if (unit === 'm') {
    return amount * 60;
  } else if (unit === 'h') {
    return amount * 60 * 60;
  } else if (unit === 'd') {
    return amount * 60 * 60 * 24;
  }
  throw new Error(`JWT_EXPIRES_IN has an unknown unit: "${duration}"`);
}

@Module({
  imports: [
    UsersModule,
    // NFR-2: tokens signed with JWT_SECRET, expiring after JWT_EXPIRES_IN.
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<EnvironmentVariables, true>) => ({
        secret: config.get('JWT_SECRET', { infer: true }),
        signOptions: {
          algorithm: 'HS256',
          // A number means seconds.
          expiresIn: toSeconds(config.get('JWT_EXPIRES_IN', { infer: true })),
        },
        // Accept only the algorithm we sign with.
        verifyOptions: { algorithms: ['HS256'] },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, AuthGuard],
  // Posts and comments will use AuthGuard, which needs JwtService.
  exports: [AuthGuard, JwtModule],
})
export class AuthModule {}
