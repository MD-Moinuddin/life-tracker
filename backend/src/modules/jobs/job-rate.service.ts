import { NotFoundError, ValidationError } from "../../lib/errors";
import { RATE_FROM_START, toRateResponse } from "../../lib/job-rate";
import { hasPrismaCode } from "../../lib/prisma-errors";
import { assertJobOwned } from "./job.service";
import * as repository from "./job-rate.repository";
import type { CreateRateInput, UpdateRateInput } from "./job-rate.schema";

export class RateNotFoundError extends NotFoundError {
  constructor() {
    super("Rate not found");
  }
}

class RateDateTakenError extends ValidationError {
  constructor() {
    super({ validFrom: ["This job already has a rate from that date"] });
  }
}

function isFirstRate(rate: { validFrom: Date }) {
  return rate.validFrom.toISOString().slice(0, 10) === RATE_FROM_START;
}

async function requireOwnedRate(userId: string, jobId: string, rateId: string) {
  const rate = await repository.findRateForUser(jobId, rateId, userId);
  if (!rate) {
    throw new RateNotFoundError();
  }
  return rate;
}

export async function createRate(
  userId: string,
  jobId: string,
  input: CreateRateInput,
) {
  await assertJobOwned(userId, jobId);
  try {
    return toRateResponse(await repository.createRate(jobId, input));
  } catch (error) {
    if (hasPrismaCode(error, "P2002")) {
      throw new RateDateTakenError();
    }
    throw error;
  }
}

export async function updateRate(
  userId: string,
  jobId: string,
  rateId: string,
  input: UpdateRateInput,
) {
  const rate = await requireOwnedRate(userId, jobId, rateId);
  if (isFirstRate(rate) && input.validFrom !== undefined) {
    throw new ValidationError({
      validFrom: ["The first rate always starts from the beginning"],
    });
  }
  try {
    return toRateResponse(await repository.updateRate(rate.id, input));
  } catch (error) {
    if (hasPrismaCode(error, "P2002")) {
      throw new RateDateTakenError();
    }
    throw error;
  }
}

// The first rate can never be deleted, so a job always keeps at least one.
export async function deleteRate(
  userId: string,
  jobId: string,
  rateId: string,
) {
  const rate = await requireOwnedRate(userId, jobId, rateId);
  if (isFirstRate(rate)) {
    throw new ValidationError({ rate: ["The first rate cannot be deleted"] });
  }
  await repository.deleteRate(rate.id);
}
