"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";

import { logTarget } from "@/app/(entry)/life/goals/actions";
import { Card } from "@/components/ui/card";
import { fieldInput } from "@/components/vida/field-row";
import { FormError } from "@/components/vida/form-error";
import { SubmitButton } from "@/components/vida/pending";
import { useFormAction } from "@/lib/use-form-action";

// Log progress on a personal goal ("8" km, "1" book; "-1" fixes a mistake). Clears after saving.
export function LogForm({ goalId, unit }: { goalId: string; unit: string }) {
  const t = useTranslations("Goals.targets");
  const [state, onSubmit, pending] = useFormAction(logTarget.bind(null, goalId));
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) form.current?.reset();
  }, [state]);

  return (
    <form ref={form} onSubmit={onSubmit} className="space-y-2">
      <Card className="gap-0 py-1">
        <label className="flex min-h-tap-target items-center justify-between gap-3">
          <span className="type-body">{t("log")}</span>
          <span className="flex items-center gap-2">
            <input name="amount" inputMode="decimal" required autoComplete="off" placeholder="1" className={`${fieldInput} w-20`} />
            <span className="type-body text-muted-foreground">{unit}</span>
          </span>
        </label>
      </Card>
      <p className="type-caption px-1 text-muted-foreground">{t("undo")}</p>
      <FormError message={state?.error} />
      <SubmitButton pending={pending} label={t("logButton")} pendingLabel={t("form.saving")} />
    </form>
  );
}
