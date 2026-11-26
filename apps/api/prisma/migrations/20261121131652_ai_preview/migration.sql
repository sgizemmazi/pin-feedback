-- AlterEnum
ALTER TYPE "PinStatus" ADD VALUE 'APPROVED';

-- AlterTable
ALTER TABLE "Pin" ADD COLUMN     "elementContext" JSONB;

-- AlterTable
ALTER TABLE "Proposal" ADD COLUMN     "targetSelector" TEXT NOT NULL DEFAULT '';
