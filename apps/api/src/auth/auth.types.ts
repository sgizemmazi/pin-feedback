import type { Role } from '../generated/prisma/client.js';

/** Token'ın içine yazılan bilgi. Kısa tutulur; şifre gibi gizli şeyler asla konmaz. */
export type JwtPayload = {
  sub: string; // kullanıcının id'si
  org: string; // firmasının id'si
  role: Role;
};

/** Giriş yapmış kullanıcı. Guard bunu her isteğe ekler. */
export type AuthUser = {
  id: string;
  organizationId: string;
  role: Role;
};
