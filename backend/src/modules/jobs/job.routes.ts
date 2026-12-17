import { Router } from "express";
import { requireAuth } from "../../middleware/require-auth";
import {
  createJobHandler,
  deleteJobHandler,
  listJobsHandler,
  updateJobHandler,
} from "./job.controller";
import {
  createRateHandler,
  deleteRateHandler,
  updateRateHandler,
} from "./job-rate.controller";

export const jobRouter = Router();

jobRouter.use(requireAuth);

jobRouter.get("/", listJobsHandler);
jobRouter.post("/", createJobHandler);
jobRouter.patch("/:id", updateJobHandler);
jobRouter.delete("/:id", deleteJobHandler);
jobRouter.post("/:id/rates", createRateHandler);
jobRouter.patch("/:id/rates/:rateId", updateRateHandler);
jobRouter.delete("/:id/rates/:rateId", deleteRateHandler);
