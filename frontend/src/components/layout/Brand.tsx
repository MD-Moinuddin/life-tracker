import { APP_NAME } from "../../lib/app-name";
import { classNames } from "../../lib/class-names";
import { LogoMark } from "./LogoMark";

interface BrandProps {
  className?: string;
}

// The product name with its logo mark, shared by the app shell and the
// login and signup pages.
export function Brand({ className }: BrandProps) {
  return (
    <span
      className={classNames(
        "flex items-center gap-2 font-bold tracking-tight text-ink",
        className,
      )}
    >
      <LogoMark className="h-7 w-7" />
      {APP_NAME}
    </span>
  );
}
