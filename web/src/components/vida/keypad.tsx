"use client";

import { Delete } from "lucide-react";

import { cn } from "@/lib/utils";

const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", ",", "0", "back"] as const;
export type KeypadKey = (typeof keys)[number];

// Valor grande do ecrã de adicionar despesa/abastecimento.
export function Amount({ value, currency = "€", className }: { value: string; currency?: string; className?: string }) {
  return (
    <p className={cn("type-display-xl text-center", className)} aria-live="polite">
      {value || "0"} <span className="text-muted-foreground">{currency}</span>
    </p>
  );
}

// Teclado numérico de 3 colunas. `onKey` recebe "0"-"9", "," ou "back".
export function Keypad({ onKey, className }: { onKey: (key: KeypadKey) => void; className?: string }) {
  return (
    <div className={cn("grid grid-cols-3 gap-2", className)}>
      {keys.map((k) => (
        <button
          key={k}
          type="button"
          onClick={() => onKey(k)}
          aria-label={k === "back" ? "Apagar" : k === "," ? "Vírgula" : k}
          className="flex h-12 items-center justify-center rounded-lg bg-card text-xl font-bold outline-none transition-colors active:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
        >
          {k === "back" ? <Delete className="size-5" aria-hidden /> : k}
        </button>
      ))}
    </div>
  );
}

// Aplica uma tecla a um valor em texto ("12,5"): máx. 2 decimais, uma vírgula.
export function applyKey(value: string, key: KeypadKey): string {
  if (key === "back") return value.slice(0, -1);
  if (key === ",") return value.includes(",") ? value : (value || "0") + ",";
  const [, dec] = value.split(",");
  if (dec !== undefined && dec.length >= 2) return value;
  if (value === "0") return key;
  return value + key;
}
