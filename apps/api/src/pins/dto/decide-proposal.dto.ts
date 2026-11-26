import { IsIn } from 'class-validator';

export class DecideProposalDto {
  @IsIn(['APPROVED', 'REJECTED'], { message: 'Karar APPROVED ya da REJECTED olmalı.' })
  decision: 'APPROVED' | 'REJECTED';
}
