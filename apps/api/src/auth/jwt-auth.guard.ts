import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import type { AuthUser, JwtPayload } from './auth.types.js';
import { IS_PUBLIC_KEY } from './decorators.js';

type RequestWithUser = { headers: { authorization?: string }; user?: AuthUser };

const extractBearerToken = (header: string | undefined): string | null => {
  const [type, token] = header?.split(' ') ?? [];
  return type === 'Bearer' && token ? token : null;
};

/**
 * Kapıdaki görevli. Her isteğe bakar:
 * "Authorization: Bearer <token>" yoksa ya da token geçersizse içeri almaz.
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<RequestWithUser>();
    const token = extractBearerToken(request.headers.authorization);
    if (!token) throw new UnauthorizedException('Giriş yapmalısın.');

    try {
      const payload = await this.jwt.verifyAsync<JwtPayload>(token);
      request.user = { id: payload.sub, organizationId: payload.org, role: payload.role };
      return true;
    } catch {
      throw new UnauthorizedException('Oturumun geçersiz ya da süresi dolmuş.');
    }
  }
}
