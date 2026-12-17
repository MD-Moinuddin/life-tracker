import { useState } from "react";
import { PHONE_QUERY } from "../../lib/breakpoints";
import { useMediaQuery } from "../../hooks/useMediaQuery";
import { classNames } from "../../lib/class-names";
import { jobColor } from "../../lib/job-color";
import { relativeDayLabel } from "../../lib/relative-day";
import { formatCents, shiftEarningsCents } from "../../lib/shift-earnings";
import {
  formatDay,
  formatDuration,
  formatTimeRange,
} from "../../lib/shift-format";
import type { Shift } from "../../lib/shifts-api";
import { ActionMenu } from "../ui/ActionMenu";
import type { ActionMenuItem } from "../ui/ActionMenu";
import { DateTile } from "./DateTile";
import { ShiftActionSheet } from "./ShiftActionSheet";

interface ShiftRowProps {
  shift: Shift;
  today: string;
  // The next shift to start: drawn with a soft highlight.
  isNext?: boolean;
  // Name the day ("Today", "Tomorrow") on the row. Off where a heading already
  // names the day.
  showRelativeDay?: boolean;
  // Name the job on the row. Off on a job's own page, where the title already
  // says it; the row then starts with the time.
  showJob?: boolean;
  // With these the row can be pressed: on a screen it edits the shift, on a
  // phone it offers Edit and Delete in a sheet. A "..." menu (not on a phone)
  // keeps both too.
  onEdit?: (shift: Shift) => void;
  onDelete?: (shift: Shift) => void;
}

function describeShift(shift: Shift) {
  return `${shift.job.name}, ${formatDay(shift.date)}, ${formatTimeRange(shift)}`;
}

export function ShiftRow({
  shift,
  today,
  isNext = false,
  showRelativeDay = true,
  showJob = true,
  onEdit,
  onDelete,
}: ShiftRowProps) {
  const isPhone = useMediaQuery(PHONE_QUERY);
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const relative = showRelativeDay ? relativeDayLabel(shift.date, today) : null;
  const actions: ActionMenuItem[] = [];
  if (onEdit) {
    actions.push({ label: "Edit shift", onSelect: () => onEdit(shift) });
  }
  if (onDelete) {
    actions.push({
      label: "Delete shift…",
      tone: "danger",
      onSelect: () => onDelete(shift),
    });
  }

  // A phone needs the sheet only when there is more than one thing to do.
  const opensSheet = isPhone && onEdit !== undefined && onDelete !== undefined;
  const isPressable = onEdit !== undefined || onDelete !== undefined;

  function handlePress() {
    if (opensSheet) {
      setIsSheetOpen(true);
    } else if (onEdit) {
      onEdit(shift);
    } else {
      onDelete?.(shift);
    }
  }

  const content = (
    <>
      <DateTile date={shift.date} />
      <div className="min-w-0 flex-1 text-left">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <p className="min-w-0 truncate font-semibold text-ink">
            {showJob ? shift.job.name : formatTimeRange(shift)}
          </p>
          {relative && (
            <span
              className={classNames(
                "shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold whitespace-nowrap",
                relative === "Today"
                  ? "bg-accent text-on-accent"
                  : "bg-neutral-soft text-ink-muted",
              )}
            >
              {relative}
            </span>
          )}
        </div>
        <p className="text-sm text-ink-muted tabular-nums">
          <span className="sr-only">
            {`${formatDay(shift.date)}, ${formatTimeRange(shift)}, ${formatDuration(shift.workedMinutes)}`}
          </span>
          <span aria-hidden="true">
            {showJob
              ? `${formatTimeRange(shift)} · ${formatDuration(shift.workedMinutes)}`
              : formatDuration(shift.workedMinutes)}
          </span>
        </p>
        {shift.notes && (
          <p className="mt-1 text-sm text-ink-muted">{shift.notes}</p>
        )}
      </div>
      <p className="font-semibold text-ink tabular-nums">
        {formatCents(shiftEarningsCents(shift))}
      </p>
    </>
  );

  return (
    <li
      className={classNames(
        "flex items-center border-l-4 first:rounded-t-card last:rounded-b-card",
        jobColor(shift.jobId).edge,
        isNext && "bg-accent-soft/40",
      )}
    >
      {isPressable ? (
        <button
          type="button"
          aria-label={`${opensSheet ? "Actions for" : "Edit"} ${describeShift(shift)}`}
          onClick={handlePress}
          className={
            ROW_CLASSES +
            " cursor-pointer hover:bg-neutral-soft/60 active:bg-neutral-soft"
          }
        >
          {content}
        </button>
      ) : (
        <div className={ROW_CLASSES}>{content}</div>
      )}
      {isPhone ? null : actions.length > 0 ? (
        <ActionMenu
          label={`Actions for ${describeShift(shift)}`}
          items={actions}
        />
      ) : (
        // Keeps the columns aligned on read-only lists.
        <span aria-hidden="true" className="w-9 shrink-0" />
      )}
      {isSheetOpen && onEdit && onDelete && (
        <ShiftActionSheet
          shift={shift}
          onClose={() => setIsSheetOpen(false)}
          onEdit={() => {
            setIsSheetOpen(false);
            onEdit(shift);
          }}
          onDelete={() => {
            setIsSheetOpen(false);
            onDelete(shift);
          }}
        />
      )}
    </li>
  );
}

const ROW_CLASSES =
  "flex min-w-0 flex-1 items-center gap-3 py-2.5 pr-3 pl-3 transition-colors sm:gap-4 sm:py-3 sm:pl-4";
