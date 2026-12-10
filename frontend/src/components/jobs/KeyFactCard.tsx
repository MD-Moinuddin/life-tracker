import type { ReactNode } from "react";
import { Card } from "../ui/Card";
import { EYEBROW_CLASSES } from "../ui/eyebrow";

interface KeyFactCardProps {
  // The small label on top, such as "Pay rate".
  label: string;
  children: ReactNode;
}

// One of the cards at the top of a job's page: a label and a few lines.
export function KeyFactCard({ label, children }: KeyFactCardProps) {
  return (
    <Card padded className="flex flex-col gap-1">
      <h2 className={EYEBROW_CLASSES}>{label}</h2>
      {children}
    </Card>
  );
}

// The big figure of a card, with its small unit beside it.
export function KeyFigure({ value, unit }: { value: string; unit?: string }) {
  return (
    <p className="text-2xl font-bold tracking-tight text-ink tabular-nums">
      {value}
      {unit && (
        <span className="ml-1.5 text-sm font-medium text-ink-muted">
          {unit}
        </span>
      )}
    </p>
  );
}
