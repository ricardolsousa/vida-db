import { cn } from "@/lib/utils";

// Dia do calendário de hábitos: inicial do dia (S T Q Q S S D).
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
