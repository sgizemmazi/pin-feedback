import { IsNumber, IsObject, IsOptional, IsString, IsUrl, Max, MaxLength, Min, MinLength } from 'class-validator';

export class CreatePinDto {
  @IsUrl({ require_tld: false }, { message: 'Sayfa adresi geçersiz.' })
  pageUrl: string;

  @IsString()
  @MaxLength(1000)
  selector: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  textSnippet?: string;

  @IsNumber()
  @Min(0)
  @Max(1)
  positionX: number;

  @IsNumber()
  @Min(0)
  @Max(1)
  positionY: number;

  /** Eklentinin topladığı CSS bilgisi. AI karar verirken kullanır. */
  @IsOptional()
  @IsObject()
  elementContext?: Record<string, unknown>;

  /** Balondaki ilk mesaj */
  @IsString()
  @MinLength(1, { message: 'Yorum boş olamaz.' })
  @MaxLength(5000)
  body: string;
}
