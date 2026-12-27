-- AlterTable
ALTER TABLE "FitrahRateHistory" ADD COLUMN "year" INTEGER;

UPDATE "FitrahRateHistory"
SET "year" = EXTRACT(YEAR FROM "createdAt")::INTEGER
WHERE "year" IS NULL;

DELETE FROM "FitrahRateHistory"
WHERE "id" NOT IN (
  SELECT DISTINCT ON ("year") "id"
  FROM "FitrahRateHistory"
  ORDER BY "year", "createdAt" DESC
);

ALTER TABLE "FitrahRateHistory" ALTER COLUMN "year" SET NOT NULL;

-- DropIndex
DROP INDEX "FitrahRateHistory_createdAt_idx";

-- CreateIndex
CREATE UNIQUE INDEX "FitrahRateHistory_year_key" ON "FitrahRateHistory"("year");
