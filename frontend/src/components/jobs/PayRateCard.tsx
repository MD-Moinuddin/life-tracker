import { localNow } from "../../lib/dates";
import { ratePeriods } from "../../lib/job-rate";
import type { JobRate } from "../../lib/job-rate";
import { formatEuro } from "../../lib/money";
import { formatDateWithYear } from "../../lib/shift-format";
import { KeyFactCard, KeyFigure } from "./KeyFactCard";

interface PayRateCardProps {
  job: { rates: JobRate[] };
  // Whether the rate history below the cards is open.
  isOpen: boolean;
  onToggle: () => void;
  // The id of the history, for the button that opens it.
  historyId: string;
}

// The rate in effect now, the next raise if one is coming, and the way to the
// whole rate history.
export function PayRateCard({
  job,
  isOpen,
  onToggle,
  historyId,
}: PayRateCardProps) {
  const periods = ratePeriods(job.rates, localNow().slice(0, 10));
  const current = periods.find((period) => period.status === "current");
  const next = periods.find((period) => period.status === "upcoming");

  return (
    <KeyFactCard label="Pay rate">
      <KeyFigure
        value={current ? formatEuro(current.rate.hourlyRate) : "–"}
        unit="/ hour"
      />
      <p className="text-sm text-ink-muted">
        {next
          ? `Raise to ${formatEuro(next.rate.hourlyRate)} from ${formatDateWithYear(next.from)}`
          : "No raise planned"}
      </p>
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={historyId}
        onClick={onToggle}
        className="mt-1 min-h-11 self-start text-sm font-semibold text-accent hover:underline sm:min-h-0"
      >
        {isOpen ? "Hide rates" : "Manage rates ›"}
      </button>
    </KeyFactCard>
  );
}
