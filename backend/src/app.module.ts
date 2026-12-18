import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  EnvironmentVariables,
  validate,
} from './config/env.validation.js';
import { AuthModule } from './auth/auth.module.js';
import { DatabaseTimeZoneCheck } from './common/database/database-time-zone.check.js';
import { UsersModule } from './users/users.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<EnvironmentVariables, true>) => ({
        type: 'mariadb',
        host: config.get('DB_HOST', { infer: true }),
        port: config.get('DB_PORT', { infer: true }),
        username: config.get('DB_USER', { infer: true }),
        password: config.get('DB_PASSWORD', { infer: true }),
        database: config.get('DB_NAME', { infer: true }),
        charset: 'utf8mb4',
        // DATETIME columns hold UTC. Without this, mysql2 reads and writes
        // them as Node's local time, so timestamps shift by the zone offset.
        timezone: 'Z',
        autoLoadEntities: true,
        synchronize: false,
        migrationsRun: false,
        // NFR-6: never log SQL or its parameters
        logging: false,
      }),
    }),
    // NFR-3: global limit of 100 requests per 60 seconds per client
    ThrottlerModule.forRoot([{ name: 'default', ttl: 60_000, limit: 100 }]),
    UsersModule,
    AuthModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    // Refuses to start unless the database runs in UTC (see timezone: 'Z' above).
    DatabaseTimeZoneCheck,
  ],
})
export class AppModule {}
