import type { JobType } from "../../generated/prisma/enums";
import { RATE_FROM_START } from "../../lib/job-rate";
import { prisma } from "../../lib/prisma";
import { hasPrismaCode } from "../../lib/prisma-errors";

interface JobData {
  name: string;
  hourlyRate: string;
  type: JobType;
  vacationHoursPerYear?: string | null;
  vacationCarryOverHours?: string;
  vacationCarryOverYear?: number | null;
}

// A @db.Date column holds a calendar date, so UTC midnight keeps it from
// shifting with the server's time zone.
function toDbDate(date: string) {
  return new Date(`${date}T00:00:00Z`);
}

// The rates of a job, oldest first. Shared by every query that prices days.
export const jobRatesInclude = {
  select: { id: true, hourlyRate: true, validFrom: true },
  orderBy: { validFrom: "asc" },
} as const;

export function listJobsByUser(userId: string) {
  return prisma.job.findMany({
    where: { userId },
    orderBy: { createdAt: "asc" },
    include: { _count: { select: { shifts: true } }, rates: jobRatesInclude },
  });
}

export function findJobByIdForUser(id: string, userId: string) {
  return prisma.job.findFirst({ where: { id, userId } });
}

// The job's rate becomes its first rate, valid from the start.
export function createJob(userId: string, data: JobData) {
  return prisma.job.create({
    data: {
      ...data,
      userId,
      rates: {
        create: {
          hourlyRate: data.hourlyRate,
          validFrom: toDbDate(RATE_FROM_START),
        },
      },
    },
    include: { rates: jobRatesInclude },
  });
}

export async function updateJobForUser(
  id: string,
  userId: string,
  data: Partial<Omit<JobData, "hourlyRate">>,
) {
  try {
    return await prisma.job.update({
      where: { id, userId },
      data,
      include: { rates: jobRatesInclude },
    });
  } catch (error) {
    // Prisma throws P2025 when no row matches; report that as null.
    if (hasPrismaCode(error, "P2025")) {
      return null;
    }
    throw error;
  }
}

export async function deleteJobForUser(id: string, userId: string) {
  const { count } = await prisma.job.deleteMany({ where: { id, userId } });
  return count > 0;
}
