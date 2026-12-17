-- CreateTable
CREATE TABLE "JobRate" (
    "id" TEXT NOT NULL,
    "jobId" TEXT NOT NULL,
    "hourlyRate" DECIMAL(8,2) NOT NULL,
    "validFrom" DATE NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "JobRate_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "JobRate_jobId_validFrom_key" ON "JobRate"("jobId", "validFrom");

-- AddForeignKey
ALTER TABLE "JobRate" ADD CONSTRAINT "JobRate_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "Job"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Every existing job gets its current rate as the first rate, valid from the
-- start, so no price changes.
INSERT INTO "JobRate" ("id", "jobId", "hourlyRate", "validFrom")
SELECT 'rate_' || "id", "id", "hourlyRate", DATE '2000-01-01' FROM "Job";
