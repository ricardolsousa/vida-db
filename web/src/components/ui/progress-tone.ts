// Plain module (no "use client") so server components can pick a tone too.
export type ProgressTone = "default" | "warn" | "danger";

// Fill follows the risk: brand < 70%, amber 70–85%, coral above.
export function progressTone(pct: number): ProgressTone {
  return pct > 85 ? "danger" : pct >= 70 ? "warn" : "default";
}
