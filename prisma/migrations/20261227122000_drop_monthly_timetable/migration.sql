-- DropTable
DROP TABLE IF EXISTS "MonthlyTimetable";

-- Remove leftover monthly timetable settings
DELETE FROM "Setting"
WHERE "key" IN (
  'monthly_timetable_month',
  'monthly_timetable_year',
  'monthly_timetable_published'
);
