import { useState } from "react";
import { useToast } from "../../hooks/useToast";
import { localNow } from "../../lib/dates";
import { RATE_FROM_START, ratePeriods } from "../../lib/job-rate";
import type { JobRate, RatePeriod } from "../../lib/job-rate";
import { formatEuro } from "../../lib/money";
import { createRate, deleteRate, updateRate } from "../../lib/rates-api";
import type { RateInput } from "../../lib/rates-api";
import { formatDateWithYear } from "../../lib/shift-format";
import { CONFIRM_DESCRIPTION_ID, ConfirmDelete } from "../ConfirmDelete";
import { Modal } from "../Modal";
import { Button } from "../ui/Button";
import { RateForm } from "./RateForm";

interface PayRateSectionProps {
  job: { id: string; rates: JobRate[] };
  // Reloads the jobs after a change.
  onChanged: () => void;
}

type Dialog =
  | { kind: "add" }
  | { kind: "edit"; rate: JobRate }
  | { kind: "delete"; rate: JobRate };

// What the rate covers, in words: "Until 9 December 2026" for the first rate
// once another one follows it, "From 10 December 2026" for the newest one.
function periodLabel({ from, until }: RatePeriod<JobRate>): string {
  if (from === RATE_FROM_START) {
    return until === null
      ? "From the start"
      : `Until ${formatDateWithYear(until)}`;
  }
  return until === null
    ? `From ${formatDateWithYear(from)}`
    : `From ${formatDateWithYear(from)} to ${formatDateWithYear(until)}`;
}

function statusLabel({ status, daysUntil }: RatePeriod<JobRate>): string {
  if (status === "current") {
    return "In effect now";
  }
  if (status === "past") {
    return "No longer in effect";
  }
  return daysUntil === 1 ? "Starts tomorrow" : `Starts in ${daysUntil} days`;
}

export function PayRateSection({ job, onChanged }: PayRateSectionProps) {
  const toast = useToast();
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const periods = ratePeriods(job.rates, localNow().slice(0, 10));
  const close = () => setDialog(null);

  function finish(message: string) {
    close();
    onChanged();
    toast.show(message);
  }

  async function handleAdd(values: RateInput) {
    await createRate(job.id, values);
    finish("Rate added");
  }

  async function handleEdit(rate: JobRate, values: RateInput) {
    await updateRate(job.id, rate.id, {
      hourlyRate: values.hourlyRate,
      ...(rate.validFrom === RATE_FROM_START
        ? {}
        : { validFrom: values.validFrom }),
    });
    finish("Rate updated");
  }

  async function handleDelete(rate: JobRate) {
    await deleteRate(job.id, rate.id);
    finish("Rate deleted");
  }

  return (
    <section aria-labelledby="pay-rate-heading" className="mb-6">
      <div className="mb-2 flex items-center justify-between gap-3">
        <h2 id="pay-rate-heading" className="text-lg font-semibold text-ink">
          Pay rate
        </h2>
        <Button
          size="compact"
          variant="secondary"
          onClick={() => setDialog({ kind: "add" })}
        >
          Raise from a date
        </Button>
      </div>
      <p className="mb-3 text-sm text-ink-muted">
        A new rate only changes the days from its start date on; earlier days
        keep the rate they had.
      </p>
      <ul className="divide-y divide-border rounded-card border border-border bg-surface">
        {periods.map((period) => {
          const { rate } = period;
          const label = periodLabel(period);
          return (
            <li key={rate.id} className="flex items-center gap-3 px-3.5 py-2.5">
              <span className="min-w-0 flex-1">
                <span className="block text-ink">{label}</span>
                <span
                  className={
                    period.status === "current"
                      ? "block text-sm font-medium text-accent-ink"
                      : "block text-sm text-ink-muted"
                  }
                >
                  {statusLabel(period)}
                </span>
              </span>
              <strong className="tabular-nums text-ink">
                {formatEuro(rate.hourlyRate)}
              </strong>
              <Button
                size="compact"
                variant="secondary"
                aria-label={`Edit rate ${label}`}
                onClick={() => setDialog({ kind: "edit", rate })}
              >
                Edit
              </Button>
              {rate.validFrom !== RATE_FROM_START && (
                <Button
                  size="compact"
                  variant="danger-outline"
                  aria-label={`Delete rate ${label}`}
                  onClick={() => setDialog({ kind: "delete", rate })}
                >
                  Delete
                </Button>
              )}
            </li>
          );
        })}
      </ul>

      <Modal
        open={dialog?.kind === "add"}
        title="Raise from a date"
        onClose={close}
      >
        {dialog?.kind === "add" && (
          <RateForm
            isFirst={false}
            submitLabel="Save rate"
            onSubmit={handleAdd}
            onCancel={close}
          />
        )}
      </Modal>
      <Modal open={dialog?.kind === "edit"} title="Edit rate" onClose={close}>
        {dialog?.kind === "edit" && (
          <RateForm
            key={dialog.rate.id}
            isFirst={dialog.rate.validFrom === RATE_FROM_START}
            initial={{
              hourlyRate: dialog.rate.hourlyRate,
              validFrom: dialog.rate.validFrom,
            }}
            submitLabel="Save rate"
            onSubmit={(values) => handleEdit(dialog.rate, values)}
            onCancel={close}
          />
        )}
      </Modal>
      <Modal
        open={dialog?.kind === "delete"}
        title="Delete rate?"
        describedBy={CONFIRM_DESCRIPTION_ID}
        onClose={close}
      >
        {dialog?.kind === "delete" && (
          <ConfirmDelete
            confirmLabel="Delete rate"
            onConfirm={() => handleDelete(dialog.rate)}
            onCancel={close}
          >
            <p>
              Days from {formatDateWithYear(dialog.rate.validFrom)} on will be
              paid at the rate before it again.
            </p>
          </ConfirmDelete>
        )}
      </Modal>
    </section>
  );
}
