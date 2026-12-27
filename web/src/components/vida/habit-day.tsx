import { cn } from "@/lib/utils";

// Habit calendar day: initial of the weekday (M T W T F S S), filled when done.
// With `onClick` it is a button that marks or unmarks the day; `off` = not a day of the habit
// (muted, not tappable); `today` gets a ring. `ariaLabel` says the date and its state.
export function HabitDay({
  label,
  done,
  today,
  off,
  ariaLabel,
  onClick,
}: {
  label: string;
  done?: boolean;
  today?: boolean;
  off?: boolean;
  ariaLabel?: string;
  onClick?: () => void;
}) {
  const cls = cn(
    "type-label flex size-[30px] items-center justify-center rounded-full",
    done ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
    off && !done && "bg-transparent opacity-50",
    today && "ring-2 ring-border ring-offset-2 ring-offset-card",
  );
  if (!onClick || off) {
    return (
      <div className={cls} aria-label={ariaLabel} role={ariaLabel ? "img" : undefined}>
        {label}
      </div>
    );
  }
  return (
    // 30px circle centred in a 44px tap area (no negative margins: the row spaces the buttons).
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      aria-pressed={Boolean(done)}
      className="flex size-11 items-center justify-center rounded-full outline-none transition-transform focus-visible:ring-2 focus-visible:ring-ring motion-safe:active:scale-90"
    >
      <span className={cls}>{label}</span>
    </button>
  );
}
