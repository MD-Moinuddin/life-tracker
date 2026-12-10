import { useState } from "react";
import { useLeaveYear } from "../../hooks/useLeave";
import { localNow } from "../../lib/dates";
import type { JobWithShiftCount } from "../../lib/jobs-api";
import { formatDuration, formatSignedDuration } from "../../lib/shift-format";
import { vacationBalance, vacationSettingOf } from "../../lib/vacation";
import { Button } from "../ui/Button";
import { ProgressBar } from "../ui/ProgressBar";
import { KeyFactCard, KeyFigure } from "./KeyFactCard";

interface JobVacationCardProps {
  job: JobWithShiftCount;
  // The id of the vacation section further down the page.
  sectionId: string;
}

// This year's paid vacation of a job that tracks it: what is left, and the way
// to the full section.
export function JobVacationCard({ job, sectionId }: JobVacationCardProps) {
  const [today] = useState(() => localNow().slice(0, 10));
  const year = Number(today.slice(0, 4));
  const { state, reload } = useLeaveYear(year);
  const label = `Paid vacation · ${year}`;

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
        <p className="text-sm text-ink-muted">Could not load paid leave.</p>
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

  const balance = vacationBalance({
    setting: vacationSettingOf(job),
    year,
    leave: state.data.filter((entry) => entry.jobId === job.id),
    today,
  });
  const total = balance.entitlementMinutes + balance.carriedOverMinutes;
  const used = balance.takenMinutes + balance.plannedMinutes;

  return (
    <KeyFactCard label={label}>
      <KeyFigure
        value={formatSignedDuration(balance.leftMinutes)}
        unit="left"
      />
      <ProgressBar
        value={used}
        max={Math.max(total, 1)}
        label="Paid vacation booked this year"
        valueText={`${formatDuration(used)} of ${formatDuration(total)} booked`}
        className="my-1"
      />
      <p className="text-sm text-ink-muted">
        {`${formatDuration(used)} of ${formatDuration(total)} booked`}
      </p>
      <a
        href={`#${sectionId}`}
        className="mt-1 min-h-11 self-start text-sm font-semibold text-accent hover:underline sm:min-h-0"
      >
        Plan leave ›
      </a>
    </KeyFactCard>
  );
}
