import { useState } from "react";
import type { ReactNode } from "react";
import type { LoadState } from "../../hooks/useLoad";
import type { ShiftLists } from "../../hooks/useShiftLists";
import type { Leave } from "../../lib/leave-api";
import { formatDateRange } from "../../lib/shift-format";
import { groupWithLeave, weekTitle } from "../../lib/shift-groups";
import type { LeaveClamp } from "../../lib/shift-groups";
import type { Shift } from "../../lib/shifts-api";
import { LoadBoundary } from "../LoadBoundary";
import { PeriodNavigator } from "../PeriodNavigator";
import { EmptyState } from "../ui/EmptyState";
import { SegmentedControl } from "../ui/SegmentedControl";
import { STICKY_ON_PHONE } from "../ui/sticky-on-phone";
import { ShiftGroup } from "./ShiftGroup";

export type ShiftTab = "upcoming" | "history";
type Tab = ShiftTab;

const TAB_OPTIONS: { value: Tab; label: string }[] = [
  { value: "upcoming", label: "Upcoming" },
  { value: "history", label: "History" },
];

interface LeaveHandlers {
  onEditLeave?: (leave: Leave) => void;
  onDeleteLeave?: (leave: Leave) => void;
}

interface ShiftsBlockProps extends LeaveHandlers {
  state: LoadState<Shift[]>;
  // Never holds the shifts back: until it is ready the list has no leave.
  leaveState: LoadState<Leave[]>;
  order: "oldest-first" | "newest-first";
  // History: the leave goes under the viewed week (see groupWithLeave).
  leaveClamp?: LeaveClamp;
  emptyMessage: string;
  today: string;
  highlightNext?: boolean;
  showJob: boolean;
  onEdit?: (shift: Shift) => void;
  onDelete?: (shift: Shift) => void;
}

const NO_LEAVE: Leave[] = [];

function ShiftsBlock({
  state,
  leaveState,
  order,
  leaveClamp,
  emptyMessage,
  today,
  highlightNext = false,
  showJob,
  onEdit,
  onDelete,
  onEditLeave,
  onDeleteLeave,
}: ShiftsBlockProps) {
  const leave = leaveState.status === "ready" ? leaveState.data : NO_LEAVE;
  return (
    <LoadBoundary state={state} noun="your shifts">
      {(shifts) =>
        shifts.length === 0 && leave.length === 0 ? (
          <EmptyState>{emptyMessage}</EmptyState>
        ) : (
          groupWithLeave(shifts, leave, order, leaveClamp).map((week) => (
            <ShiftGroup
              key={week.weekStart}
              title={weekTitle(week.weekStart, today, formatDateRange)}
              week={week}
              leave={week.leave}
              leaveDays={week.leaveDays}
              today={today}
              nextShiftId={highlightNext ? shifts[0]?.id : undefined}
              showJob={showJob}
              onEdit={onEdit}
              onDelete={onDelete}
              onEditLeave={onEditLeave}
              onDeleteLeave={onDeleteLeave}
            />
          ))
        )
      }
    </LoadBoundary>
  );
}

interface ShiftSectionsProps extends LeaveHandlers {
  lists: ShiftLists;
  // A page that has its own switch (Upcoming | History | Week) passes the tab
  // it shows and the switch itself; without them the list has its own tabs.
  tab?: Tab;
  switcher?: ReactNode;
  // Name the job on every row. Off on a job's own page, where the title says it.
  showJob?: boolean;
  onEdit?: (shift: Shift) => void;
  onDelete?: (shift: Shift) => void;
}

export function ShiftSections({
  lists,
  tab: controlledTab,
  switcher,
  showJob = true,
  onEdit,
  onDelete,
  onEditLeave,
  onDeleteLeave,
}: ShiftSectionsProps) {
  const [ownTab, setOwnTab] = useState<Tab>("upcoming");
  const tab = controlledTab ?? ownTab;

  return (
    <>
      <div className={STICKY_ON_PHONE}>
        <div className="mb-4 flex items-center justify-between gap-3 max-sm:mb-2">
          {switcher ?? (
            <SegmentedControl
              label="Shift period"
              options={TAB_OPTIONS}
              value={tab}
              onChange={setOwnTab}
              fillOnPhone
            />
          )}
        </div>
        {tab === "history" && (
          <PeriodNavigator
            className="mb-3 max-sm:mb-0"
            label={formatDateRange(lists.weekStart, lists.weekEnd)}
            unit="week"
            canGoNext={lists.canGoNext}
            onPrevious={lists.previousWeek}
            onNext={lists.nextWeek}
          />
        )}
      </div>

      {tab === "upcoming" ? (
        <section aria-label="Upcoming shifts">
          <ShiftsBlock
            state={lists.upcoming}
            leaveState={lists.upcomingLeave}
            order="oldest-first"
            emptyMessage="No upcoming shifts."
            today={lists.today}
            highlightNext
            showJob={showJob}
            onEdit={onEdit}
            onDelete={onDelete}
            onEditLeave={onEditLeave}
            onDeleteLeave={onDeleteLeave}
          />
        </section>
      ) : (
        <section aria-label="Shift history">
          <ShiftsBlock
            state={lists.history}
            leaveState={lists.historyLeave}
            order="newest-first"
            leaveClamp={{ weekStart: lists.weekStart, before: lists.today }}
            emptyMessage="No finished shifts in this week."
            today={lists.today}
            showJob={showJob}
            onEdit={onEdit}
            onDelete={onDelete}
            onEditLeave={onEditLeave}
            onDeleteLeave={onDeleteLeave}
          />
        </section>
      )}
    </>
  );
}
