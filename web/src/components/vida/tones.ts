// Tom de cada módulo/estado: fundo -tint com texto -ink do mesmo tom.
// ok Finanças · warn aviso/dívida · info Animais · amber Carro · blue Casa e Documentos
export type Tone = "ok" | "warn" | "info" | "amber" | "blue";

export const toneClass: Record<Tone, string> = {
  ok: "bg-brand-tint text-brand",
  warn: "bg-coral-tint text-coral-ink",
  info: "bg-violet-tint text-violet-ink",
  amber: "bg-amber-tint text-amber-ink",
  blue: "bg-blue-tint text-blue-ink",
};
