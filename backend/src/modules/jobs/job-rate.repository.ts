import { prisma } from "../../lib/prisma";

// A @db.Date column holds a calendar date, so UTC midnight keeps it from
// shifting with the server's time zone.
function toDbDate(date: string) {
  return new Date(`${date}T00:00:00Z`);
}

export function createRate(
  jobId: string,
  data: { hourlyRate: string; validFrom: string },
) {
  return prisma.jobRate.create({
    data: {
      jobId,
      hourlyRate: data.hourlyRate,
      validFrom: toDbDate(data.validFrom),
    },
  });
}

// Only a rate of this job that belongs to this user.
export function findRateForUser(jobId: string, rateId: string, userId: string) {
  return prisma.jobRate.findFirst({
    where: { id: rateId, jobId, job: { userId } },
  });
}

export function updateRate(
  id: string,
  data: { hourlyRate?: string; validFrom?: string },
) {
  return prisma.jobRate.update({
    where: { id },
    data: {
      ...(data.hourlyRate === undefined ? {} : { hourlyRate: data.hourlyRate }),
      ...(data.validFrom === undefined
        ? {}
        : { validFrom: toDbDate(data.validFrom) }),
    },
  });
}

export function deleteRate(id: string) {
  return prisma.jobRate.delete({ where: { id } });
}
