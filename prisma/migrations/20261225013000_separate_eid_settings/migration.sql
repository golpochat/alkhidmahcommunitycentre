-- AlterTable
ALTER TABLE "MosquePrayerConfig" ADD COLUMN "eidFitrDate" DATE;
ALTER TABLE "MosquePrayerConfig" ADD COLUMN "eidFitrLive" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "MosquePrayerConfig" ADD COLUMN "eidAdhaDate" DATE;
ALTER TABLE "MosquePrayerConfig" ADD COLUMN "eidAdhaLive" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "MosqueEidSlot" ADD COLUMN "eidType" TEXT;

UPDATE "MosqueEidSlot" AS slot
SET "eidType" = config."eidType"
FROM "MosquePrayerConfig" AS config
WHERE slot."mosquePrayerConfigId" = config."id"
  AND config."eidType" IS NOT NULL;

UPDATE "MosqueEidSlot"
SET "eidType" = 'ADHA'
WHERE "eidType" IS NULL;

ALTER TABLE "MosqueEidSlot" ALTER COLUMN "eidType" SET NOT NULL;

UPDATE "MosquePrayerConfig"
SET
  "eidFitrDate" = "eidDate",
  "eidFitrLive" = true
WHERE "eidType" = 'FITR'
  AND "eidDate" IS NOT NULL;

UPDATE "MosquePrayerConfig"
SET
  "eidAdhaDate" = "eidDate",
  "eidAdhaLive" = true
WHERE "eidType" = 'ADHA'
  AND "eidDate" IS NOT NULL;

-- DropIndex
DROP INDEX "MosqueEidSlot_mosquePrayerConfigId_index_key";

-- CreateIndex
CREATE UNIQUE INDEX "MosqueEidSlot_mosquePrayerConfigId_eidType_index_key" ON "MosqueEidSlot"("mosquePrayerConfigId", "eidType", "index");
