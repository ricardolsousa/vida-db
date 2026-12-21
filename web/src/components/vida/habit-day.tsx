import { cn } from "@/lib/utils";

// Habit calendar day: initial of the weekday (M T W T F S S).
export function HabitDay({ label, done }: { label: string; done?: boolean }) {
  return (
    <div
      className={cn(
        "type-label flex size-[30px] items-center justify-center rounded-full",
        done ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
      )}
    >
      <span className="sr-only">{done ? "Cumprido" : "Por cumprir"}: </span>
      {label}
    </div>
  );
}
