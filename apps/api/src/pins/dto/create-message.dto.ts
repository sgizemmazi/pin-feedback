import { IsString, MaxLength, MinLength } from 'class-validator';

export class CreateMessageDto {
  @IsString()
  @MinLength(1, { message: 'Mesaj boş olamaz.' })
  @MaxLength(5000)
  body: string;
}
