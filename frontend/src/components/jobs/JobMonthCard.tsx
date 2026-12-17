import { useCallback, useState } from "react";
import { useLoad } from "../../hooks/useLoad";
import { localNow } from "../../lib/dates";
import { jobMonthFigures, miniJobLimitFigures } from "../../lib/job-month";
import type { JobType } from "../../lib/jobs-api";
import { formatCents } from "../../lib/shift-earnings";
import { getSummary } from "../../lib/summary-api";
import { formatPeriod } from "../../lib/summary-period";
import { Button } from "../ui/Button";
import { ProgressBar } from "../ui/ProgressBar";
import { KeyFactCard, KeyFigure } from "./KeyFactCard";

interface JobMonthCardProps {
  job: { id: string; type: JobType };
}

// This month's planned pay of the job. For a mini-job it is set against the
// monthly limit; the API says whether the limit is passed.
export function JobMonthCard({ job }: JobMonthCardProps) {
  const [now] = useState(localNow);
  const today = now.slice(0, 10);
  const month = formatPeriod("month", today);
  const load = useCallback(
    () => getSummary({ range: "month", date: today, now }),
    [today, now],
  );
  const { state, reload } = useLoad(load);
  const isMiniJob = job.type === "mini_job";
  const label = `${isMiniJob ? "Mini-job limit" : "This month"} · ${month}`;

  if (state.status === "loading") {
    return (
      <KeyFactCard label={label}>
        <p className="text-ink-muted">Loading…</p>
      </KeyFactCard>
    );
  }
  if (state.status === "error") {
    return (
      <KeyFactCard label={label}>
        <p className="text-sm text-ink-muted">Could not load this month.</p>
        <Button
          size="compact"
          variant="secondary"
          className="self-start"
          onClick={reload}
        >
          Retry
        </Button>
      </KeyFactCard>
    );
  }

  const own = jobMonthFigures(state.data, job.id);
  const limit = isMiniJob ? miniJobLimitFigures(state.data) : null;

  if (!limit) {
    return (
      <KeyFactCard label={label}>
        <KeyFigure value={formatCents(own.plannedCents)} unit="planned" />
        <p className="text-sm text-ink-muted">
          {`${formatCents(own.earnedCents)} earned so far`}
        </p>
      </KeyFactCard>
    );
  }

  const planned = formatCents(limit.plannedCents);
  const max = formatCents(limit.limitCents);
  return (
    <KeyFactCard label={label}>
      <KeyFigure value={planned} unit="planned" />
      <ProgressBar
        value={limit.plannedCents}
        max={limit.limitCents}
        label="Planned mini-job earnings against the monthly limit"
        valueText={`${planned} of ${max}`}
        tone={limit.isOver ? "warning" : "accent"}
        className="my-1"
      />
      <p className="text-sm text-ink-muted">
        {limit.isOver
          ? `Over the ${max} limit by ${formatCents(limit.overCents)}`
          : `${formatCents(limit.leftCents)} left before the ${max} limit`}
      </p>
    </KeyFactCard>
  );
}
