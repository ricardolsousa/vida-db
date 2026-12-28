// Tone of each module/state: -tint background with -ink text of the same tone.
// ok Finance · warn warning/debt · info Pets · amber Car · blue Home and Documents
export type Tone = "ok" | "warn" | "info" | "amber" | "blue";

export const toneClass: Record<Tone, string> = {
  ok: "bg-brand-tint text-brand",
  warn: "bg-coral-tint text-coral-ink",
  info: "bg-violet-tint text-violet-ink",
  amber: "bg-amber-tint text-amber-ink",
  blue: "bg-blue-tint text-blue-ink",
};

// Chip (Badge variant) per task priority; an overdue task uses the solid "destructive" chip.
export const PRIORITY_TONE = { high: "warn", medium: "amber", low: "blue" } as const;
