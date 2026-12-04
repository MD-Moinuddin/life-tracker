import { APP_NAME } from "../../lib/app-name";
import { ROUTES } from "../../lib/routes";
import { BrandLink } from "./BrandLink";

// The foot of every signed-in page. It is the one place to add the privacy and
// imprint links when those pages exist.
export function AppFooter() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-6 text-sm text-ink-muted sm:px-6">
        <BrandLink to={ROUTES.dashboard} className="text-base" />
        <p>{`© ${new Date().getFullYear()} ${APP_NAME}`}</p>
      </div>
    </footer>
  );
}
