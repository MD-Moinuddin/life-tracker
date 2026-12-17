-- Prices come from "JobRate" now; nothing reads this column any more.
ALTER TABLE "Job" DROP COLUMN "hourlyRate";
