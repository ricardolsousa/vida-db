"use client";

import * as React from "react";
import { Progress as ProgressPrimitive } from "radix-ui";

import { cn } from "@/lib/utils";
import type { ProgressTone as Tone } from "./progress-tone";

const indicator: Record<Tone, string> = {
  default: "bg-primary",
  warn: "bg-amber",
  danger: "bg-coral",
};

function Progress({
  className,
  value,
  tone = "default",
  onHero = false,
  ...props
}: React.ComponentProps<typeof ProgressPrimitive.Root> & { tone?: Tone; onHero?: boolean }) {
  return (
    <ProgressPrimitive.Root
      data-slot="progress"
      className={cn("relative h-2 w-full overflow-hidden rounded-xs", onHero ? "bg-white/25" : "bg-muted", className)}
      value={value}
      {...props}
    >
      <ProgressPrimitive.Indicator
        data-slot="progress-indicator"
        className={cn("h-full rounded-xs transition-all", onHero ? "bg-amber" : indicator[tone])}
        style={{ width: `${Math.min(100, Math.max(0, value ?? 0))}%` }}
      />
    </ProgressPrimitive.Root>
  );
}

export { Progress };
