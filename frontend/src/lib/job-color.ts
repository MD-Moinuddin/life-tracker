// Tailwind only generates classes it can read in the source, so every class is
// written out in full. The colours are the --color-job-* tokens.
// edge: the colour of a card's left edge only (use with border-l-4; the other
// sides stay neutral). dot: a small solid swatch. tile: a soft tint with
// the colour as its text, for a monogram. block: a soft tint to fill a shift
// block (text on it stays the normal ink).
export const JOB_COLORS = [
  {
    edge: "border-l-job-1",
    dot: "bg-job-1",
    tile: "bg-job-1/12 text-job-1",
    block: "bg-job-1/10",
  },
  {
    edge: "border-l-job-2",
    dot: "bg-job-2",
    tile: "bg-job-2/12 text-job-2",
    block: "bg-job-2/10",
  },
  {
    edge: "border-l-job-3",
    dot: "bg-job-3",
    tile: "bg-job-3/12 text-job-3",
    block: "bg-job-3/10",
  },
  {
    edge: "border-l-job-4",
    dot: "bg-job-4",
    tile: "bg-job-4/12 text-job-4",
    block: "bg-job-4/10",
  },
  {
    edge: "border-l-job-5",
    dot: "bg-job-5",
    tile: "bg-job-5/12 text-job-5",
    block: "bg-job-5/10",
  },
  {
    edge: "border-l-job-6",
    dot: "bg-job-6",
    tile: "bg-job-6/12 text-job-6",
    block: "bg-job-6/10",
  },
] as const;

// The same job always gets the same colour, on every page and every visit,
// without storing anything.
export function jobColor(jobId: string) {
  let hash = 0;
  for (const char of jobId) {
    hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  }
  return JOB_COLORS[hash % JOB_COLORS.length] ?? JOB_COLORS[0];
}
