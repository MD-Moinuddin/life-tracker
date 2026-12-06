import { useState, type FormEvent } from "react";
import type { FieldErrors } from "../../lib/api-client";
import { localNow } from "../../lib/dates";
import { toFormErrors } from "../../lib/form-errors";
import { parseEuroInput } from "../../lib/money";
import type { RateInput } from "../../lib/rates-api";
import { Alert } from "../ui/Alert";
import { Button } from "../ui/Button";
import { DialogBody, DialogFooter } from "../ui/DialogParts";
import { Field } from "../ui/Field";
import { Input } from "../ui/Input";

interface RateFormProps {
  initial?: RateInput;
  // The first rate cannot start on another date.
  isFirst: boolean;
  submitLabel: string;
  onSubmit: (values: RateInput) => Promise<void>;
  onCancel?: () => void;
}

const RATE_MESSAGE = "Enter the hourly rate as an amount, for example 14.60";
const DATE_MESSAGE = "Pick the date the rate starts";

// New raises start on 1 January of next year, the usual date of a new minimum
// wage.
function defaultStart(): string {
  return `${Number(localNow().slice(0, 4)) + 1}-01-01`;
}

export function RateForm({
  initial,
  isFirst,
  submitLabel,
  onSubmit,
  onCancel,
}: RateFormProps) {
  const [hourlyRate, setHourlyRate] = useState(initial?.hourlyRate ?? "");
  const [validFrom, setValidFrom] = useState(
    initial?.validFrom ?? defaultStart(),
  );
  const [errors, setErrors] = useState<FieldErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Days that already passed are re-priced too: say so before saving.
  const isBackdated =
    !isFirst && validFrom !== "" && validFrom < localNow().slice(0, 10);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const rate = parseEuroInput(hourlyRate);
    const problems: FieldErrors = {};
    if (rate === null) {
      problems.hourlyRate = [RATE_MESSAGE];
    }
    if (!isFirst && validFrom === "") {
      problems.validFrom = [DATE_MESSAGE];
    }
    setErrors(problems);
    if (rate === null || problems.validFrom) {
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit({ hourlyRate: rate, validFrom });
    } catch (error) {
      setErrors(toFormErrors(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="flex min-h-0 flex-auto flex-col"
    >
      <DialogBody>
        <div className="space-y-4">
          {errors.form && (
            <Alert tone="danger" role="alert">
              {errors.form.map((message) => (
                <p key={message}>{message}</p>
              ))}
            </Alert>
          )}
          <Field label="Hourly rate" errors={errors.hourlyRate ?? []}>
            {(control) => (
              <div className="relative">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-ink-muted"
                >
                  €
                </span>
                <Input
                  {...control}
                  name="hourlyRate"
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  placeholder="14.60"
                  required
                  className="pl-7"
                  disabled={isSubmitting}
                  value={hourlyRate}
                  onChange={(event) => setHourlyRate(event.target.value)}
                />
              </div>
            )}
          </Field>
          {!isFirst && (
            <Field label="Valid from" errors={errors.validFrom ?? []}>
              {(control) => (
                <Input
                  {...control}
                  name="validFrom"
                  type="date"
                  required
                  disabled={isSubmitting}
                  value={validFrom}
                  onChange={(event) => setValidFrom(event.target.value)}
                />
              )}
            </Field>
          )}
          {isBackdated && (
            <Alert tone="warning">
              This date has already passed. Shifts and leave from this date on
              will be paid at the new rate, including days that already passed.
            </Alert>
          )}
        </div>
      </DialogBody>
      <DialogFooter>
        {onCancel && (
          <Button
            variant="secondary"
            onClick={onCancel}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
        )}
        <Button type="submit" loading={isSubmitting}>
          {isSubmitting ? "Saving…" : submitLabel}
        </Button>
      </DialogFooter>
    </form>
  );
}
