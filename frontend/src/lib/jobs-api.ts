import { authedFetch } from "./authed-api";
import type { JobRate } from "./job-rate";

export type JobType = "part_time" | "mini_job";

export interface Job {
  id: string;
  name: string;
  hourlyRate: string;
  rates: JobRate[];
  type: JobType;
  vacationHoursPerYear: string | null;
  vacationCarryOverHours: string;
  vacationCarryOverYear: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface JobWithShiftCount extends Job {
  shiftCount: number;
}

export interface JobInput {
  name: string;
  hourlyRate: string;
  type: JobType;
  vacationHoursPerYear?: string | null;
  vacationCarryOverHours?: string;
  vacationCarryOverYear?: number | null;
}

export type JobUpdate = Omit<JobInput, "hourlyRate">;

// A job's rate is changed through its rate history, not by editing the job.
export function withoutRate(input: JobInput): JobUpdate {
  return {
    name: input.name,
    type: input.type,
    vacationHoursPerYear: input.vacationHoursPerYear,
    vacationCarryOverHours: input.vacationCarryOverHours,
    vacationCarryOverYear: input.vacationCarryOverYear,
  };
}

export function listJobs() {
  return authedFetch<JobWithShiftCount[]>("/api/jobs");
}

export function createJob(input: JobInput) {
  return authedFetch<Job>("/api/jobs", { method: "POST", body: input });
}

export function updateJob(id: string, input: Partial<JobUpdate>) {
  return authedFetch<Job>(`/api/jobs/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: input,
  });
}

export function deleteJob(id: string) {
  return authedFetch<void>(`/api/jobs/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}
