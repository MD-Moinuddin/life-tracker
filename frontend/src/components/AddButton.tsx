import { Button } from "./ui/Button";
import { Icon } from "./ui/Icon";

interface AddButtonProps {
  label: string;
  onClick: () => void;
}

// The page's main "add" action. It sits in the page header on every screen, so
// it never covers the content on a phone.
export function AddButton({ label, onClick }: AddButtonProps) {
  return (
    <Button onClick={onClick}>
      <Icon name="plus" className="h-4 w-4" />
      {label}
    </Button>
  );
}
