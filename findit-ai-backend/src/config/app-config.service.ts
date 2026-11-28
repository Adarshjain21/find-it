import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'staging', 'production']).default('development'),
  APP_NAME: z.string().default('findit-ai-backend'),
  APP_PORT: z.coerce.number().int().positive().default(3000),
  APP_HOST: z.string().default('0.0.0.0'),
  APP_URL: z.string().url().default('http://localhost:3000'),
  API_PREFIX: z.string().default('api'),
  API_VERSION: z.string().default('v1'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),

  FRONTEND_URL: z.string().url().default('http://localhost:3001'),
  CORS_ORIGINS: z.string().default('http://localhost:3001'),

  DATABASE_URL: z.string().min(1),

  REDIS_HOST: z.string().default('localhost'),
  REDIS_PORT: z.coerce.number().int().positive().default(6379),
  REDIS_PASSWORD: z.string().optional().default(''),
  REDIS_DB: z.coerce.number().int().min(0).default(0),

  JWT_ACCESS_SECRET: z.string().min(32),
  JWT_REFRESH_SECRET: z.string().min(32),
  JWT_ACCESS_TTL: z.coerce.number().int().positive().default(900),
  JWT_REFRESH_TTL: z.coerce.number().int().positive().default(1_209_600),
  PASSWORD_HASH_ALGO: z.enum(['argon2id', 'bcrypt']).default('argon2id'),
  ARGON2_MEMORY_COST: z.coerce.number().int().positive().default(19456),
  ARGON2_TIME_COST: z.coerce.number().int().positive().default(2),
  ARGON2_PARALLELISM: z.coerce.number().int().positive().default(1),

  RATE_LIMIT_TTL: z.coerce.number().int().positive().default(60),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(120),
  AUTH_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(10),

  STORAGE_DRIVER: z.enum(['local', 's3']).default('local'),
  STORAGE_LOCAL_PATH: z.string().default('./storage'),
  MAX_UPLOAD_SIZE_BYTES: z.coerce.number().int().positive().default(10 * 1024 * 1024),
  ALLOWED_IMAGE_MIME: z.string().default('image/jpeg,image/png,image/webp'),

  AI_SERVICE_URL: z.string().url().default('http://localhost:8000'),
  AI_SERVICE_TIMEOUT_MS: z.coerce.number().int().positive().default(30_000),
  AI_SERVICE_INTERNAL_TOKEN: z.string().min(16),

  MATCH_THRESHOLD_STRONG: z.coerce.number().min(0).max(100).default(85),
  MATCH_THRESHOLD_POSSIBLE: z.coerce.number().min(0).max(100).default(65),
  MATCH_THRESHOLD_WEAK: z.coerce.number().min(0).max(100).default(40),
  MATCH_WEIGHT_SEMANTIC: z.coerce.number().min(0).max(1).default(0.3),
  MATCH_WEIGHT_IMAGE: z.coerce.number().min(0).max(1).default(0.25),
  MATCH_WEIGHT_CATEGORY: z.coerce.number().min(0).max(1).default(0.15),
  MATCH_WEIGHT_LOCATION: z.coerce.number().min(0).max(1).default(0.15),
  MATCH_WEIGHT_TIME: z.coerce.number().min(0).max(1).default(0.1),
  MATCH_WEIGHT_ATTRIBUTES: z.coerce.number().min(0).max(1).default(0.05),
  MATCH_ALGORITHM_VERSION: z.string().default('1.0.0'),

  DEFAULT_TIMEZONE: z.string().default('Asia/Kolkata'),
  DEFAULT_LANGUAGE: z.string().default('en'),
  SUPPORTED_LANGUAGES: z.string().default('en,hi'),
});

export type AppEnv = z.infer<typeof envSchema>;

@Injectable()
export class AppConfigService {
  private readonly env: AppEnv;

  constructor(private readonly cfg: ConfigService) {
    const parsed = envSchema.safeParse(process.env);
    if (!parsed.success) {
      const issues = parsed.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`).join('\n');
      throw new Error(`Invalid environment configuration:\n${issues}`);
    }
    this.env = parsed.data;
  }

  get<T extends keyof AppEnv>(key: T): AppEnv[T] {
    return this.env[key];
  }

  get appName(): string { return this.env.APP_NAME; }
  get port(): number { return this.env.APP_PORT; }
  get host(): string { return this.env.APP_HOST; }
  get apiPrefix(): string { return this.env.API_PREFIX; }
  get apiVersion(): string { return this.env.API_VERSION; }
  get logLevel(): string { return this.env.LOG_LEVEL; }
  get nodeEnv(): string { return this.env.NODE_ENV; }
  get isDev(): boolean { return this.env.NODE_ENV === 'development'; }
  get isProd(): boolean { return this.env.NODE_ENV === 'production'; }
  get isTest(): boolean { return this.env.NODE_ENV === 'test'; }

  get corsOrigins(): string[] {
    return this.env.CORS_ORIGINS.split(',').map((s) => s.trim()).filter(Boolean);
  }

  get rateLimitTtlSeconds(): number { return this.env.RATE_LIMIT_TTL; }
  get rateLimitMax(): number { return this.env.RATE_LIMIT_MAX; }
  get authRateLimitMax(): number { return this.env.AUTH_RATE_LIMIT_MAX; }

  get jwt() {
    return {
      accessSecret: this.env.JWT_ACCESS_SECRET,
      refreshSecret: this.env.JWT_REFRESH_SECRET,
      accessTtlSeconds: this.env.JWT_ACCESS_TTL,
      refreshTtlSeconds: this.env.JWT_REFRESH_TTL,
    };
  }

  get argon2() {
    return {
      memoryCost: this.env.ARGON2_MEMORY_COST,
      timeCost: this.env.ARGON2_TIME_COST,
      parallelism: this.env.ARGON2_PARALLELISM,
    };
  }

  get redis() {
    return {
      host: this.env.REDIS_HOST,
      port: this.env.REDIS_PORT,
      password: this.env.REDIS_PASSWORD || undefined,
      db: this.env.REDIS_DB,
    };
  }

  get ai() {
    return {
      url: this.env.AI_SERVICE_URL,
      timeoutMs: this.env.AI_SERVICE_TIMEOUT_MS,
      internalToken: this.env.AI_SERVICE_INTERNAL_TOKEN,
    };
  }

  get storage() {
    return {
      driver: this.env.STORAGE_DRIVER,
      localPath: this.env.STORAGE_LOCAL_PATH,
      maxUploadBytes: this.env.MAX_UPLOAD_SIZE_BYTES,
      allowedMime: this.env.ALLOWED_IMAGE_MIME.split(',').map((s) => s.trim()),
    };
  }

  get matching() {
    return {
      thresholdStrong: this.env.MATCH_THRESHOLD_STRONG,
      thresholdPossible: this.env.MATCH_THRESHOLD_POSSIBLE,
      thresholdWeak: this.env.MATCH_THRESHOLD_WEAK,
      weights: {
        semantic: this.env.MATCH_WEIGHT_SEMANTIC,
        image: this.env.MATCH_WEIGHT_IMAGE,
        category: this.env.MATCH_WEIGHT_CATEGORY,
        location: this.env.MATCH_WEIGHT_LOCATION,
        time: this.env.MATCH_WEIGHT_TIME,
        attributes: this.env.MATCH_WEIGHT_ATTRIBUTES,
      },
      algorithmVersion: this.env.MATCH_ALGORITHM_VERSION,
    };
  }

  get locale() {
    return {
      defaultTimezone: this.env.DEFAULT_TIMEZONE,
      defaultLanguage: this.env.DEFAULT_LANGUAGE,
      supportedLanguages: this.env.SUPPORTED_LANGUAGES.split(',').map((s) => s.trim()),
    };
  }
}
