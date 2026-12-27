"use client";

import { useEffect, useRef } from "react";

import { Button } from "@/components/ui/button";
import { useFormAction } from "@/lib/use-form-action";
import type { ActionState } from "@/types/actions";
import { icons } from "./icons";
import { Spinner } from "./pending";
import { FormError } from "./form-error";

// One text field and a + button, for adding a row in place (a subtask, a list), plus an
// optional short second field (`extra`, e.g. a shopping item's quantity).
// Clears itself after a successful save; errors show under the field.
export function InlineAddForm({
  action: serverAction,
  label,
  placeholder,
  maxLength = 200,
  extra,
}: {
  action: (state: ActionState, fd: FormData) => Promise<ActionState>;
  label: string;
  placeholder: string;
  maxLength?: number;
  extra?: { name: string; label: string; placeholder: string; maxLength: number };
}) {
  const [state, onSubmit, pending] = useFormAction(serverAction);
  const form = useRef<HTMLFormElement>(null);
  const Plus = icons.plus;

  useEffect(() => {
    if (state?.ok) form.current?.reset();
  }, [state]);

  return (
    <form ref={form} onSubmit={onSubmit} className="space-y-2">
      <div className="flex items-center gap-2 px-2">
        <input
          name="title"
          aria-label={label}
          placeholder={placeholder}
          required
          maxLength={maxLength}
          autoComplete="off"
          className="min-h-tap-target min-w-0 flex-1 rounded-sm bg-transparent font-bold outline-none placeholder:font-medium placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
        />
        {extra && (
          <input
            name={extra.name}
            aria-label={extra.label}
            placeholder={extra.placeholder}
            maxLength={extra.maxLength}
            autoComplete="off"
            className="min-h-tap-target w-16 rounded-sm bg-transparent text-right outline-none placeholder:font-medium placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
          />
        )}
        <Button type="submit" variant="secondary" size="icon" disabled={pending} aria-label={label}>
          {pending ? <Spinner /> : <Plus aria-hidden />}
        </Button>
      </div>
      <FormError message={state?.error} className="mx-2" />
    </form>
  );
}
