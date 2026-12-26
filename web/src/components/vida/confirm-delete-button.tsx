"use client";

import { useActionState, useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ActionState } from "@/types/actions";
import { Spinner } from "./pending";

const CONFIRM_MS = 4000;

// Destructive, never the primary button. The first tap arms it ("Tap again to delete");
// a second tap within a few seconds runs `action`. Otherwise it goes back to its normal state.
// The form posts `id` plus any `hidden` fields.
export function ConfirmDeleteButton({
  action: serverAction,
  id,
  hidden,
  labels,
  className,
}: {
  action: (state: ActionState, fd: FormData) => Promise<ActionState>;
  id: string;
  hidden?: Record<string, string>;
  labels: { idle: string; armed: string; pending: string };
  className?: string;
}) {
  const [state, action, pending] = useActionState(serverAction, null);
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    if (!armed || pending) return;
    const timer = setTimeout(() => setArmed(false), CONFIRM_MS);
    return () => clearTimeout(timer);
  }, [armed, pending]);

  return (
    <form action={action} className={cn("flex flex-col gap-3.5", className)}>
      <input type="hidden" name="id" value={id} />
      {Object.entries(hidden ?? {}).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}

      {state?.error && (
        <p role="alert" className="type-body rounded-xl bg-coral-tint px-3 py-2 text-coral-ink">
          {state.error}
        </p>
      )}

      <Button
        type="submit"
        variant={armed ? "destructive" : "ghost"}
        disabled={pending}
        onClick={(e) => {
          if (armed) return;
          // Always a submit button (switching its type mid-click could submit on the first tap).
          e.preventDefault();
          setArmed(true);
        }}
        className={cn("w-full", !armed && "text-destructive")}
      >
        <span aria-live="polite">
          {pending && <Spinner />}
          {pending ? labels.pending : armed ? labels.armed : labels.idle}
        </span>
      </Button>
    </form>
  );
}
