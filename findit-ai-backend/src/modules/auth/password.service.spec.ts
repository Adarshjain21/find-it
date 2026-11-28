import { PasswordService } from './password.service';
import { AppConfigService } from '../../config/app-config.service';

describe('PasswordService', () => {
  const cfg = {
    argon2: { memoryCost: 1024, timeCost: 1, parallelism: 1 },
  } as unknown as AppConfigService;

  const svc = new PasswordService(cfg);

  it('hashes and verifies a password', async () => {
    const h = await svc.hash('CorrectHorse!Battery9');
    expect(h).toMatch(/^\$argon2id\$/);
    await expect(svc.verify(h, 'CorrectHorse!Battery9')).resolves.toBe(true);
    await expect(svc.verify(h, 'WrongPassword!')).resolves.toBe(false);
  });

  it('returns false on malformed hash instead of throwing', async () => {
    await expect(svc.verify('not-a-hash', 'anything')).resolves.toBe(false);
  });
});
