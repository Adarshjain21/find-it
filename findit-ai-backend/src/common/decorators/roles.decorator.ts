import { SetMetadata } from '@nestjs/common';
import type { Role } from '../constants/roles';

export const ROLES_KEY = 'roles';
export const Roles = (...roles: Role[]): MethodDecorator & ClassDecorator =>
  SetMetadata(ROLES_KEY, roles);
