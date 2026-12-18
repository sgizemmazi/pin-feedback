import { IsEmail, IsIn, IsString, MaxLength, MinLength } from 'class-validator';

export const USER_ROLES = ['ADMIN', 'DEVELOPER', 'CLIENT'] as const;

export class CreateUserDto {
  @IsString()
  @MinLength(2, { message: 'Ad en az 2 karakter olmalı.' })
  @MaxLength(80)
  name: string;

  @IsEmail({}, { message: 'Geçerli bir e-posta yaz.' })
  @MaxLength(160)
  email: string;

  @IsIn(USER_ROLES, { message: 'Rol ADMIN, DEVELOPER ya da CLIENT olmalı.' })
  role: (typeof USER_ROLES)[number];

  /** İlk şifre. Kişiye ayrıca iletilir. */
  @IsString()
  @MinLength(8, { message: 'Şifre en az 8 karakter olmalı.' })
  @MaxLength(128)
  password: string;
}
