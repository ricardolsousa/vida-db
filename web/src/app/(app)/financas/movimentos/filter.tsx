"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

export type Tipo = "todos" | "despesas" | "receitas";

// Chips Todos | Despesas | Receitas: mudam o ?tipo= do URL (o servidor filtra).
export function TipoFilter({ value }: { value: Tipo }) {
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();

  return (
    <ToggleGroup
      type="single"
      value={value}
      aria-label="Filtrar movimentos"
      onValueChange={(v) => {
        if (!v) return; // não deixar ficar sem seleção
        const next = new URLSearchParams(params);
        if (v === "todos") next.delete("tipo");
        else next.set("tipo", v);
        const qs = next.toString();
        router.replace(qs ? `${path}?${qs}` : path, { scroll: false });
      }}
    >
      <ToggleGroupItem value="todos">Todos</ToggleGroupItem>
      <ToggleGroupItem value="despesas">Despesas</ToggleGroupItem>
      <ToggleGroupItem value="receitas">Receitas</ToggleGroupItem>
    </ToggleGroup>
  );
}
