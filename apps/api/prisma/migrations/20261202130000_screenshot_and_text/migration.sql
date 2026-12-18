-- AlterTable
ALTER TABLE "Pin" ADD COLUMN     "screenshot" TEXT,
ADD COLUMN     "screenshotMeta" JSONB;

-- AlterTable
ALTER TABLE "Proposal" ADD COLUMN     "textChange" JSONB;
