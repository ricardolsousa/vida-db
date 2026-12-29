"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";

import { addContribution } from "@/app/(entry)/life/goals/actions";
import { Card } from "@/components/ui/card";
import { fieldInput } from "@/components/vida/field-row";
import { FormError } from "@/components/vida/form-error";
import { SubmitButton } from "@/components/vida/pending";
import type { Locale } from "@/i18n/locales";
import { formatMoneyInput } from "@/lib/money-input";
import { cn } from "@/lib/utils";
import { useFormAction } from "@/lib/use-form-action";

// Put money aside for the goal, or take some out: a two-way switch, the amount and Save.
// Clears after saving; on an error the amount stays.
export function ContributionForm({ goalId }: { goalId: string }) {
  const t = useTranslations("Goals");
  const locale = useLocale() as Locale;
  const [kind, setKind] = useState<"add" | "withdraw">("add");
  const [state, onSubmit, pending] = useFormAction(addContribution.bind(null, goalId));
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) form.current?.reset();
  }, [state]);

  return (
    <form ref={form} onSubmit={onSubmit} className="space-y-2">
      <Card className="gap-3 py-3">
        <div role="radiogroup" aria-label={t("contributions")} className="grid grid-cols-2 gap-1 rounded-xl bg-muted p-1">
          {(["add", "withdraw"] as const).map((k) => (
            <label
              key={k}
              className={cn(
                "type-label flex min-h-10 cursor-pointer items-center justify-center rounded-lg transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
                kind === k ? "bg-card text-foreground shadow-sm" : "text-muted-foreground",
              )}
            >
              <input type="radio" name="kind" value={k} checked={kind === k} onChange={() => setKind(k)} className="sr-only" />
              {k === "add" ? t("add") : t("withdraw")}
            </label>
          ))}
        </div>
        <label className="flex min-h-tap-target items-center justify-between gap-3">
          <span className="type-body">{t("amount")}</span>
          <input name="amount" inputMode="decimal" required autoComplete="off" placeholder={formatMoneyInput(0, locale)} className={`${fieldInput} w-32`} />
        </label>
      </Card>
      <FormError message={state?.error} />
      <SubmitButton pending={pending} label={kind === "add" ? t("add") : t("withdraw")} pendingLabel={t("form.saving")} />
    </form>
  );
}
