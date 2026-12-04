import { APP_NAME } from "../../lib/app-name";

// The wording beside the sign-in forms, in one place.
export const AUTH_PANEL = {
  headline: "Know what you have earned, and what is still to come",
  benefits: [
    "Several jobs in one view, each in its own colour",
    "A warning before you pass the mini-job limit",
    "Made for your phone, free to use",
  ],
  label: `About ${APP_NAME}`,
} as const;

export const AUTH_DEMO = {
  lead: "Just looking?",
  action: "Try the demo",
  trail: "with sample data.",
} as const;

export const AUTH_BACK_TO_HOME = "Back to home";
