import { IsEmail, IsString, MinLength } from 'class-validator';

/** Login isteğinin gövdesi. Kurallara uymayan istek daha içeri girmeden reddedilir. */
export class LoginDto {
  @IsEmail({}, { message: 'Geçerli bir e-posta gir.' })
  email: string;

  @IsString()
  @MinLength(8, { message: 'Şifre en az 8 karakter olmalı.' })
  password: string;
}
