import { createParamDecorator, ExecutionContext, SetMetadata } from '@nestjs/common';
import type { Role } from '../generated/prisma/client.js';
import type { AuthUser } from './auth.types.js';

export const IS_PUBLIC_KEY = 'isPublic';
export const ROLES_KEY = 'roles';

/** Bu endpoint'e giriş yapmadan da ulaşılabilir. Örnek: login. */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

/** Bu endpoint'e sadece verilen roller ulaşabilir. Örnek: @Roles('ADMIN') */
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);

/** Controller içinde giriş yapmış kullanıcıyı verir. Örnek: list(@CurrentUser() user: AuthUser) */
export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AuthUser =>
    context.switchToHttp().getRequest<{ user: AuthUser }>().user,
);
