import { cn } from "@/lib/utils";

// Native input/select inside a FieldRow: aligned right, transparent, one line (add a width for inputs).
export const fieldInput =
  "min-h-tap-target max-w-[13rem] truncate rounded-sm bg-transparent text-right outline-none placeholder:font-medium placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring";

// Form row: label on the left, value on the right. Group 3 to 5 in a Card.
export function FieldRow({
  label,
  children,
  className,
}: {
  label: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex min-h-tap-target items-center gap-3", className)}>
      <span className="type-caption text-muted-foreground">{label}</span>
      <span className="type-headline ml-auto text-right">{children}</span>
    </div>
  );
}
