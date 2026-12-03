import { classNames } from "../../lib/class-names";
import { addDays } from "../../lib/dates";
import { jobColor } from "../../lib/job-color";
import { formatDay, formatTileDate } from "../../lib/shift-format";
import type { Shift } from "../../lib/shifts-api";

// The id of a day's block in the agenda, which the strip scrolls to.
export function weekDayId(day: string): string {
  return `week-day-${day}`;
}

interface WeekDayStripProps {
  weekStart: string;
  today: string;
  shifts: Shift[];
}

const MAX_DOTS = 3;

// Phone only: the seven days in one row, a dot in the job's colour on each day
// with shifts and today filled. Pressing a day scrolls to it in the agenda
// below.
export function WeekDayStrip({ weekStart, today, shifts }: WeekDayStripProps) {
  const days = Array.from({ length: 7 }, (_, index) =>
    addDays(weekStart, index),
  );

  return (
    <ol className="mb-3 grid grid-cols-7 gap-1">
      {days.map((day) => {
        const { weekday, day: dayOfMonth } = formatTileDate(day);
        const jobIds = [
          ...new Set(
            shifts.filter((shift) => shift.date === day).map((s) => s.jobId),
          ),
        ].slice(0, MAX_DOTS);
        const isToday = day === today;
        return (
          <li key={day}>
            <button
              type="button"
              aria-label={`Go to ${formatDay(day)}`}
              onClick={() =>
                document.getElementById(weekDayId(day))?.scrollIntoView?.({
                  behavior: "smooth",
                  block: "start",
                })
              }
              className="flex min-h-14 w-full flex-col items-center justify-center gap-0.5 rounded-control transition-colors hover:bg-neutral-soft active:bg-neutral-soft"
            >
              <span className="text-xs font-medium text-ink-muted">
                {weekday}
              </span>
              <span
                className={classNames(
                  "grid h-8 w-8 place-items-center rounded-full text-base font-bold",
                  isToday ? "bg-accent text-on-accent" : "text-ink",
                )}
              >
                {dayOfMonth}
              </span>
              <span aria-hidden="true" className="flex h-1.5 gap-0.5">
                {jobIds.map((jobId) => (
                  <span
                    key={jobId}
                    className={classNames(
                      "h-1.5 w-1.5 rounded-full",
                      jobColor(jobId).dot,
                    )}
                  />
                ))}
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
