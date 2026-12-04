import type { ReactNode } from "react";
import { classNames } from "../../lib/class-names";
import { MONEY_LABELS } from "../../lib/money-labels";
import { formatEuro } from "../../lib/money";
import { formatDuration } from "../../lib/shift-format";
import type { SummaryTotals } from "../../lib/summary-api";
import {
  earnedWithLeave,
  plannedWithLeave,
  rowHasLeave,
  stillToComeMinutesWithLeave,
  stillToComeWithLeave,
} from "../../lib/summary-totals";
import { Card } from "../ui/Card";
import { EYEBROW_CLASSES } from "../ui/eyebrow";
import { Icon } from "../ui/Icon";
import { ProgressBar } from "../ui/ProgressBar";

interface SummaryHeroProps {
  totals: SummaryTotals;
}

function Stat({
  label,
  value,
  detail,
  labelClassName,
  valueClassName,
}: {
  label: ReactNode;
  value: string;
  detail: string;
  labelClassName?: string;
  valueClassName?: string;
}) {
  return (
    <Card padded className="px-4 sm:px-6 sm:py-5">
      <p className={classNames(EYEBROW_CLASSES, labelClassName)}>{label}</p>
      <p
        className={classNames(
          "mt-1 text-3xl font-bold tracking-tight tabular-nums",
          valueClassName ?? "text-ink",
        )}
      >
        {value}
      </p>
      <p className="text-sm text-ink-muted tabular-nums">{detail}</p>
    </Card>
  );
}

// What to read first: one sentence and a bar, then the three figures that
// always add up (earned so far + still to come = total planned). The three
// words come from MONEY_LABELS.
export function SummaryHero({ totals }: SummaryHeroProps) {
  const { leave } = totals;
  const withLeave = rowHasLeave(totals);
  const earned = earnedWithLeave(totals);
  const planned = plannedWithLeave(totals);
  const plannedMinutes = totals.plannedMinutes + leave.plannedMinutes;

  return (
    <section aria-label="Totals" className="mb-3 sm:mb-4">
      <Card padded className="mb-3 px-4 sm:mb-4 sm:px-6">
        <p className="text-lg text-ink">
          {"You have earned "}
          <strong className="font-bold text-accent">
            {formatEuro(earned)}
          </strong>
          {" of "}
          <strong className="font-bold">{formatEuro(planned)}</strong>
          {" planned."}
        </p>
        <ProgressBar
          value={Number(earned)}
          max={Number(planned)}
          label="Planned earnings so far"
          valueText={`${formatEuro(earned)} of ${formatEuro(planned)}`}
          className="mt-3"
        />
      </Card>
      <div
        className={classNames(
          "grid gap-3 sm:gap-4",
          withLeave ? "sm:grid-cols-2 lg:grid-cols-4" : "sm:grid-cols-3",
        )}
      >
        <Stat
          label={MONEY_LABELS.earned}
          value={formatEuro(earned)}
          detail={
            withLeave
              ? `worked ${formatEuro(totals.earnedAmount)} + paid leave ${formatEuro(leave.earnedAmount)}`
              : `${formatDuration(totals.earnedMinutes)} finished`
          }
          valueClassName="text-accent"
        />
        <Stat
          label={MONEY_LABELS.stillToCome}
          value={formatEuro(stillToComeWithLeave(totals))}
          detail={`${formatDuration(stillToComeMinutesWithLeave(totals))} to go`}
        />
        <Stat
          label={MONEY_LABELS.total}
          value={formatEuro(planned)}
          detail={`${formatDuration(plannedMinutes)} scheduled`}
        />
        {withLeave && (
          <Stat
            label={
              <>
                <Icon name="sun" className="h-4 w-4 shrink-0 text-leave" />
                Paid leave
              </>
            }
            labelClassName="flex items-center gap-1.5"
            value={formatEuro(leave.earnedAmount)}
            detail={`${formatDuration(leave.earnedMinutes)} taken`}
            valueClassName="text-leave-ink"
          />
        )}
      </div>
    </section>
  );
}
