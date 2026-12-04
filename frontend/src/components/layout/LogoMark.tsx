import { classNames } from "../../lib/class-names";

interface LogoMarkProps {
  className?: string;
}

// The app's mark: a time ring that is part filled (the hours worked) around a
// euro sign (what they earn). The same drawing is public/favicon.svg, which
// needs its colours written out; keep the two in step. The euro is drawn with
// lines, not text, so it looks the same on every device.
export function LogoMark({ className }: LogoMarkProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 64 64"
      className={classNames("shrink-0", className)}
    >
      <rect width="64" height="64" rx="14" className="fill-accent" />
      <circle
        cx="32"
        cy="32"
        r="17"
        fill="none"
        strokeWidth="6"
        className="stroke-on-accent/35"
      />
      <circle
        cx="32"
        cy="32"
        r="17"
        fill="none"
        strokeWidth="6"
        strokeLinecap="round"
        strokeDasharray="75 107"
        transform="rotate(-90 32 32)"
        className="stroke-on-accent"
      />
      <g
        fill="none"
        strokeWidth="3"
        strokeLinecap="round"
        className="stroke-on-accent"
      >
        <path d="M38.5 26.6A8.4 8.4 0 1 0 38.5 37.4" />
        <path d="M23.8 30h11.6M23.8 34h11.6" strokeWidth="2.6" />
      </g>
    </svg>
  );
}
