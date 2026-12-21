"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";

import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

export type TypeFilter = "all" | "expenses" | "income";

// All | Expenses | Income chips: change the ?type= query param (the server filters).
export function TypeFilterChips({ value }: { value: TypeFilter }) {
  const t = useTranslations("Transactions");
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();

  return (
    <ToggleGroup
      type="single"
      value={value}
      aria-label={t("filterLabel")}
      onValueChange={(v) => {
        if (!v) return; // never leave it without a selection
        const next = new URLSearchParams(params);
        if (v === "all") next.delete("type");
        else next.set("type", v);
        const qs = next.toString();
        router.replace(qs ? `${path}?${qs}` : path, { scroll: false });
      }}
    >
      <ToggleGroupItem value="all">{t("all")}</ToggleGroupItem>
      <ToggleGroupItem value="expenses">{t("expenses")}</ToggleGroupItem>
      <ToggleGroupItem value="income">{t("income")}</ToggleGroupItem>
    </ToggleGroup>
  );
}
