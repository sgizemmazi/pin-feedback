import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class CreateTaskDto {
  @IsString()
  @MinLength(3, { message: 'Başlık en az 3 karakter olmalı.' })
  @MaxLength(200)
  title: string;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  description?: string;

  /** Boş bırakılırsa task kimseye atanmaz. */
  @IsOptional()
  @IsString()
  assigneeId?: string;
}
