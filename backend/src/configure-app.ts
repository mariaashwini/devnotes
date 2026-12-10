import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import helmet from 'helmet';
import { DatabaseExceptionFilter } from './common/filters/database-exception.filter.js';
import type { EnvironmentVariables } from './config/env.validation.js';

/**
 * Middleware, pipes and filters shared by main.ts and the e2e tests,
 * so the tests run the same request pipeline as the real app.
 */
export function configureApp(app: INestApplication): void {
  const config = app.get(ConfigService<EnvironmentVariables, true>);

  app.use(helmet());
  // NFR-5: an array makes cors echo the origin only when it matches;
  // a plain string would send FRONTEND_URL to every origin.
  app.enableCors({ origin: [config.get('FRONTEND_URL', { infer: true })] });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.useGlobalFilters(new DatabaseExceptionFilter());
}
