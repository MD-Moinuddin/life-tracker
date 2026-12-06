import type { Request, Response } from "express";
import { parseOrThrow, requireUserId } from "../../lib/http";
import { createRateSchema, updateRateSchema } from "./job-rate.schema";
import { createRate, deleteRate, updateRate } from "./job-rate.service";

export async function createRateHandler(
  req: Request<{ id: string }>,
  res: Response,
) {
  const input = parseOrThrow(createRateSchema, req.body);
  res
    .status(201)
    .json(await createRate(requireUserId(req), req.params.id, input));
}

export async function updateRateHandler(
  req: Request<{ id: string; rateId: string }>,
  res: Response,
) {
  const input = parseOrThrow(updateRateSchema, req.body);
  res
    .status(200)
    .json(
      await updateRate(
        requireUserId(req),
        req.params.id,
        req.params.rateId,
        input,
      ),
    );
}

export async function deleteRateHandler(
  req: Request<{ id: string; rateId: string }>,
  res: Response,
) {
  await deleteRate(requireUserId(req), req.params.id, req.params.rateId);
  res.status(204).end();
}
