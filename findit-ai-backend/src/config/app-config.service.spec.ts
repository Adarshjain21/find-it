import { ConfigService } from '@nestjs/config';
import { AppConfigService } from './app-config.service';

describe('AppConfigService', () => {
  const baseEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...baseEnv };
  });

  function withEnv(extra: Record<string, string>) {
    process.env = { ...baseEnv, ...extra };
    return new AppConfigService(new ConfigService());
  }

  it('parses with sensible defaults when required vars are provided', () => {
    const svc = withEnv({
      DATABASE_URL: 'postgresql://u:p@h/db',
      JWT_ACCESS_SECRET: 'a'.repeat(40),
      JWT_REFRESH_SECRET: 'b'.repeat(40),
      AI_SERVICE_INTERNAL_TOKEN: 'c'.repeat(32),
    });
    expect(svc.port).toBe(3000);
    expect(svc.apiVersion).toBe('v1');
    expect(svc.matching.algorithmVersion).toBe('1.0.0');
    expect(svc.locale.supportedLanguages).toEqual(['en', 'hi']);
  });

  it('rejects a short JWT secret', () => {
    expect(() =>
      withEnv({
        DATABASE_URL: 'postgresql://u:p@h/db',
        JWT_ACCESS_SECRET: 'short',
        JWT_REFRESH_SECRET: 'b'.repeat(40),
        AI_SERVICE_INTERNAL_TOKEN: 'c'.repeat(32),
      }),
    ).toThrow(/Invalid environment configuration/);
  });
});
