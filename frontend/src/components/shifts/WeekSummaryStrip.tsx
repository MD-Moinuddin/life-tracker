import { MONEY_LABELS } from "../../lib/money-labels";
import { pluralize } from "../../lib/plural";
import { formatCents } from "../../lib/shift-earnings";
import { formatDuration } from "../../lib/shift-format";
import type { Shift } from "../../lib/shifts-api";
import { weekFigures } from "../../lib/week-figures";
import { ProgressBar } from "../ui/ProgressBar";

interface WeekSummaryStripProps {
  shifts: Shift[];
  // The local "YYYY-MM-DDTHH:mm" that tells finished shifts from the rest.
  now: string;
  // Days of paid leave in the week; their pay is on the Summary, not here.
  leaveDays: number;
}

// The label comes first in the markup, so a screen reader says what a figure
// is before the figure.
function Figure({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col-reverse">
      <dt className="text-sm text-ink-muted">{label}</dt>
      <dd className="text-xl font-bold text-ink tabular-nums">{value}</dd>
    </div>
  );
}

// The week in four figures and a bar, above the days. Shows nothing for a week
// with no shifts and no leave: the days already say so.
export function WeekSummaryStrip({
  shifts,
  now,
  leaveDays,
}: WeekSummaryStripProps) {
  if (shifts.length === 0 && leaveDays === 0) {
    return null;
  }
  const figures = weekFigures(shifts, now);

  return (
    <section
      aria-label="Week summary"
      className="mb-4 rounded-card border border-border bg-surface p-4 shadow-card"
    >
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4">
        <Figure label="shifts" value={String(figures.shiftCount)} />
        <Figure
          label={MONEY_LABELS.earned}
          value={formatCents(figures.earnedCents)}
        />
        <Figure
          label={MONEY_LABELS.stillToCome}
          value={formatCents(figures.stillToComeCents)}
        />
        <Figure
          label={MONEY_LABELS.total}
          value={formatCents(figures.totalCents)}
        />
      </dl>
      {figures.totalMinutes > 0 && (
        <ProgressBar
          className="mt-3"
          label="Week hours finished"
          value={figures.finishedMinutes}
          max={figures.totalMinutes}
          valueText={`${formatDuration(figures.finishedMinutes)} of ${formatDuration(figures.totalMinutes)}`}
        />
      )}
      {leaveDays > 0 && (
        <p className="mt-2 text-sm text-ink-muted">
          {`${pluralize(leaveDays, "day")} paid leave this week`}
        </p>
      )}
    </section>
  );
}
