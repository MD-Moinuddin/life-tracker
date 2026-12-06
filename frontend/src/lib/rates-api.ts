import { authedFetch } from "./authed-api";
import type { JobRate } from "./job-rate";

export interface RateInput {
  hourlyRate: string;
  validFrom: string;
}

const ratesPath = (jobId: string) =>
  `/api/jobs/${encodeURIComponent(jobId)}/rates`;

const ratePath = (jobId: string, rateId: string) =>
  `${ratesPath(jobId)}/${encodeURIComponent(rateId)}`;

export function createRate(jobId: string, input: RateInput) {
  return authedFetch<JobRate>(ratesPath(jobId), {
    method: "POST",
    body: input,
  });
}

export function updateRate(
  jobId: string,
  rateId: string,
  input: Partial<RateInput>,
) {
  return authedFetch<JobRate>(ratePath(jobId, rateId), {
    method: "PATCH",
    body: input,
  });
}

export function deleteRate(jobId: string, rateId: string) {
  return authedFetch<void>(ratePath(jobId, rateId), { method: "DELETE" });
}
