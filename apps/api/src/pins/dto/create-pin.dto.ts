import { Type } from 'class-transformer';
import {
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  IsUrl,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';

/** Yorum anındaki ekran görüntüsü. */
export class ScreenshotDto {
  /** Sadece JPEG kabul edilir; yaklaşık 3 MB üst sınır. */
  @IsString()
  @Matches(/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/, { message: 'Ekran görüntüsü JPEG olmalı.' })
  @MaxLength(4_000_000)
  dataUrl: string;

  /** Elementin kutusu ve görünen alanın boyutu, CSS piksel olarak. */
  @IsObject()
  meta: {
    rect: { x: number; y: number; width: number; height: number };
    viewport: { width: number; height: number };
  };
}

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

  @IsOptional()
  @ValidateNested()
  @Type(() => ScreenshotDto)
  screenshot?: ScreenshotDto;

  /** Balondaki ilk mesaj */
  @IsString()
  @MinLength(1, { message: 'Yorum boş olamaz.' })
  @MaxLength(5000)
  body: string;
}
