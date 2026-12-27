-- AlterTable
ALTER TABLE "Donation" ADD COLUMN "fitrahPeopleCount" INTEGER;
ALTER TABLE "Donation" ADD COLUMN "fitrahRateCents" INTEGER;

-- CreateTable
CREATE TABLE "FitrahRateHistory" (
    "id" TEXT NOT NULL,
    "rateCents" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FitrahRateHistory_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "FitrahRateHistory_createdAt_idx" ON "FitrahRateHistory"("createdAt");
