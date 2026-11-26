import { IsIn } from 'class-validator';

/**
 * Elle seçilebilen durumlar sadece bunlar.
 * Diğerleri (AI çalışıyor, PR açık...) sistem tarafından otomatik verilir.
 */
export const MANUAL_STATUSES = ['OPEN', 'RESOLVED'] as const;

export class UpdateStatusDto {
  @IsIn(MANUAL_STATUSES, { message: 'Durum sadece OPEN veya RESOLVED olabilir.' })
  status: (typeof MANUAL_STATUSES)[number];
}
