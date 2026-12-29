"use client";

import { useOptimistic, useTransition } from "react";

import { Checkbox } from "@/components/ui/checkbox";

// Round tick that marks something done (a task, a reminder). Changes at once (optimistic) and
// saves in the background with `action(id, done)`; if the save fails, the page refresh puts it back.
export function DoneCheck({
  id,
  done,
  label,
  action,
}: {
  id: string;
  done: boolean;
  label: string;
  action: (id: string, done: boolean) => Promise<{ error?: string }>;
}) {
  const [checked, setChecked] = useOptimistic(done);
  const [, startTransition] = useTransition();

  return (
    <Checkbox
      checked={checked}
      aria-label={label}
      className="mx-2 size-6"
      onCheckedChange={(value) =>
        startTransition(async () => {
          setChecked(value === true);
          await action(id, value === true);
        })
      }
    />
  );
}
