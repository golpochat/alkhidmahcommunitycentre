-- AlterTable
ALTER TABLE "Class" ADD COLUMN "audience" TEXT;

-- AlterTable
ALTER TABLE "Event" ADD COLUMN "registrationOpen" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "EventRegistration" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "notes" TEXT,
    "eventId" TEXT NOT NULL,
    "privacyConsentAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EventRegistration_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "EventRegistration_eventId_createdAt_idx" ON "EventRegistration"("eventId", "createdAt");

-- AddForeignKey
ALTER TABLE "EventRegistration" ADD CONSTRAINT "EventRegistration_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Existing programmes
UPDATE "Class" SET "audience" = 'children' WHERE "slug" = 'childrens-quran-classes' AND "audience" IS NULL;
UPDATE "Class" SET "audience" = 'mixed' WHERE "slug" IN ('adult-quran-classes', 'arabic-language-beginners') AND "audience" IS NULL;

-- Open registration for workshop, iftar, and sisters programmes
UPDATE "Event"
SET "registrationOpen" = true
WHERE "slug" IN (
  'community-iftar-gathering',
  'youth-leadership-workshop',
  'sisters-halaqah'
);
