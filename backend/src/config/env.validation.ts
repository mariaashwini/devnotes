// class-transformer's implicit conversion (e.g. DB_PORT "3306" -> 3306) reads
// type metadata, so this module must not depend on Nest having loaded it.
import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import {
  IsInt,
  IsNotEmpty,
  IsString,
  IsUrl,
  Max,
  Min,
  MinLength,
  NotEquals,
  validateSync,
} from 'class-validator';

/** The JWT_SECRET value in .env.example; the app refuses to start with it. */
export const EXAMPLE_JWT_SECRET = 'change-me-to-at-least-32-random-characters';

export class EnvironmentVariables {
  @IsInt()
  @Min(1)
  @Max(65535)
  PORT: number = 3000;

  @IsString()
  @IsNotEmpty()
  DB_HOST: string;

  @IsInt()
  @Min(1)
  @Max(65535)
  DB_PORT: number;

  @IsString()
  @IsNotEmpty()
  DB_USER: string;

  @IsString()
  DB_PASSWORD: string;

  @IsString()
  @IsNotEmpty()
  DB_NAME: string;

  @IsString()
  @MinLength(32)
  @NotEquals(EXAMPLE_JWT_SECRET, {
    message: '$property is still the .env.example placeholder; generate a random one',
  })
  JWT_SECRET: string;

  @IsString()
  @IsNotEmpty()
  JWT_EXPIRES_IN: string;

  // require_tld: false allows http://localhost:5173
  @IsUrl({ require_tld: false, require_protocol: true, protocols: ['http', 'https'] })
  FRONTEND_URL: string;
}

/**
 * Checks the environment variables and throws if any is missing or invalid,
 * so the app refuses to start. Returns only the validated variables.
 */
export function validate(config: Record<string, unknown>): EnvironmentVariables {
  const env = plainToInstance(EnvironmentVariables, config, {
    enableImplicitConversion: true,
  });
  const errors = validateSync(env);

  if (errors.length > 0) {
    const details = errors
      .map((error) =>
        config[error.property] === undefined
          ? `  - ${error.property} is missing`
          : // class-validator messages already start with the variable name
            `  - ${Object.values(error.constraints ?? {}).join('; ')}`,
      )
      .join('\n');
    throw new Error(
      `Invalid environment variables (check backend/.env against .env.example):\n${details}`,
    );
  }

  return {
    PORT: env.PORT,
    DB_HOST: env.DB_HOST,
    DB_PORT: env.DB_PORT,
    DB_USER: env.DB_USER,
    DB_PASSWORD: env.DB_PASSWORD,
    DB_NAME: env.DB_NAME,
    JWT_SECRET: env.JWT_SECRET,
    JWT_EXPIRES_IN: env.JWT_EXPIRES_IN,
    FRONTEND_URL: env.FRONTEND_URL,
  };
}
