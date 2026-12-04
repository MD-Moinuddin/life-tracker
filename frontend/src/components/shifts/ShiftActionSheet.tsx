import { formatCents, shiftEarningsCents } from "../../lib/shift-earnings";
import {
  formatDay,
  formatDuration,
  formatTimeRange,
} from "../../lib/shift-format";
import type { Shift } from "../../lib/shifts-api";
import { Modal } from "../Modal";
import { Button } from "../ui/Button";
import { DialogBody, DialogFooter } from "../ui/DialogParts";

interface ShiftActionSheetProps {
  shift: Shift;
  onEdit: () => void;
  onDelete: () => void;
  onClose: () => void;
}

// What a tap on a shift row offers on a phone: the shift in a line, and the
// two things to do with it in big buttons, instead of a small "..." menu. The
// Modal is already a sheet at the bottom of a phone.
export function ShiftActionSheet({
  shift,
  onEdit,
  onDelete,
  onClose,
}: ShiftActionSheetProps) {
  return (
    <Modal open title={shift.job.name} onClose={onClose}>
      <DialogBody>
        <p className="text-ink-muted tabular-nums">
          {`${formatDay(shift.date)} · ${formatTimeRange(shift)} · ${formatDuration(shift.workedMinutes)} · ${formatCents(shiftEarningsCents(shift))}`}
        </p>
      </DialogBody>
      <DialogFooter>
        <Button onClick={onEdit}>Edit shift</Button>
        <Button variant="danger-outline" onClick={onDelete}>
          Delete shift…
        </Button>
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
      </DialogFooter>
    </Modal>
  );
}
