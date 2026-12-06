import { z } from "zod";
import { calendarDate } from "../../lib/date-schemas";
import { RATE_FROM_START } from "../../lib/job-rate";
import { hourlyRate } from "./job.schema";

// The first rate of every job starts at RATE_FROM_START; a later rate must
// start after it.
const validFrom = calendarDate.refine(
  (date) => date > RATE_FROM_START,
  "The date must be after 1 January 2000",
);

const rateFields = z.object({ hourlyRate, validFrom });

export const createRateSchema = rateFields;
export type CreateRateInput = z.infer<typeof createRateSchema>;

export const updateRateSchema = rateFields
  .partial()
  .refine(
    (data) => Object.keys(data).length > 0,
    "Provide at least one field to update",
  );
export type UpdateRateInput = z.infer<typeof updateRateSchema>;
