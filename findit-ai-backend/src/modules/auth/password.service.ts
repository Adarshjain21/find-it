import { Injectable } from '@nestjs/common';
import * as argon2 from 'argon2';
import { AppConfigService } from '../../config/app-config.service';

@Injectable()
export class PasswordService {
  constructor(private readonly cfg: AppConfigService) {}

  async hash(password: string): Promise<string> {
    const { memoryCost, timeCost, parallelism } = this.cfg.argon2;
    return argon2.hash(password, {
      type: argon2.argon2id,
      memoryCost,
      timeCost,
      parallelism,
    });
  }

  async verify(hash: string, password: string): Promise<boolean> {
    try {
      return await argon2.verify(hash, password);
    } catch {
      return false;
    }
  }
}
