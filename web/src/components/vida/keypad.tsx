"use client";

import { Delete } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { intlLocale } from "@/i18n/locales";
import { cn } from "@/lib/utils";

const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "decimal", "0", "back"] as const;
export type KeypadKey = (typeof keys)[number];

// Decimal separator of the UI language ("," in pt-PT, "." in English).
function useDecimalSeparator() {
  const locale = useLocale();
  return new Intl.NumberFormat(intlLocale[locale]).formatToParts(1.5).find((p) => p.type === "decimal")?.value ?? ".";
}

// Whether the UI language writes the currency symbol before the number ("€12" in English, "12 €" in pt-PT).
function useCurrencyFirst() {
  const locale = useLocale();
  const parts = new Intl.NumberFormat(intlLocale[locale], { style: "currency", currency: "EUR" }).formatToParts(1);
  return parts.findIndex((p) => p.type === "currency") < parts.findIndex((p) => p.type === "integer");
}

// Large amount on the add expense/refuel screens. `value` always uses "." internally.
export function Amount({ value, currency = "€", className }: { value: string; currency?: string; className?: string }) {
  const decimal = useDecimalSeparator();
  const currencyFirst = useCurrencyFirst();
  const symbol = <span className="text-muted-foreground">{currency}</span>;
  const number = (value || "0").replace(".", decimal);
  return (
    <p className={cn("type-display-xl text-center", className)} aria-live="polite">
      {currencyFirst ? (
        <>
          {symbol}
          {number}
        </>
      ) : (
        <>
          {number} {symbol}
        </>
      )}
    </p>
  );
}

// Three-column numeric keypad. `onKey` receives "0"-"9", "decimal" or "back".
export function Keypad({ onKey, className }: { onKey: (key: KeypadKey) => void; className?: string }) {
  const t = useTranslations("Keypad");
  const decimal = useDecimalSeparator();
  return (
    <div className={cn("grid grid-cols-3 gap-2", className)}>
      {keys.map((k) => (
        <button
          key={k}
          type="button"
          onClick={() => onKey(k)}
          aria-label={k === "back" ? t("delete") : k === "decimal" ? t("decimal") : k}
          className="flex h-12 items-center justify-center rounded-lg bg-card text-xl font-bold outline-none transition-colors active:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
        >
          {k === "back" ? <Delete className="size-5" aria-hidden /> : k === "decimal" ? decimal : k}
        </button>
      ))}
    </div>
  );
}

// Applies a key to a text value ("12.5"): at most 2 decimals and one decimal point.
export function applyKey(value: string, key: KeypadKey): string {
  if (key === "back") return value.slice(0, -1);
  if (key === "decimal") return value.includes(".") ? value : (value || "0") + ".";
  const [, dec] = value.split(".");
  if (dec !== undefined && dec.length >= 2) return value;
  if (value === "0") return key;
  return value + key;
}
