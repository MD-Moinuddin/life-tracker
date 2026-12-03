// The three words for the money of a period, the same on every page. They are
// lower case because they follow a figure ("€101.01 earned so far"); headings
// that show them in capitals do so with styling.
export const MONEY_LABELS = {
  // Shifts that are already finished.
  earned: "earned so far",
  // Shifts that have not finished yet: the total minus what is earned.
  stillToCome: "still to come",
  // The two together.
  total: "total planned",
} as const;
