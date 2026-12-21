"use client";

import { useLocale, useTranslations } from "next-intl";
import { useTransition } from "react";

import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { setLocale } from "@/i18n/actions";
import { cn } from "@/lib/utils";

const options = [
  { value: "en", label: "EN", name: "English" },
  { value: "pt-PT", label: "PT", name: "Português" },
] as const;

// Small EN | PT switch. Saves the choice (cookie + profile) and re-renders the page.
export function LocaleSwitcher({ className }: { className?: string }) {
  const t = useTranslations("Common");
  const locale = useLocale();
  const [pending, startTransition] = useTransition();

  return (
    <ToggleGroup
      type="single"
      value={locale}
      aria-label={t("language")}
      className={cn("gap-1", pending && "opacity-60", className)}
      onValueChange={(v) => {
        if (v && v !== locale) startTransition(() => setLocale(v));
      }}
    >
      {options.map((o) => (
        <ToggleGroupItem key={o.value} value={o.value} aria-label={o.name} lang={o.value} className="min-h-tap-target px-3">
          {o.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
