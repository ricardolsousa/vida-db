// Gera src/app/tokens.css a partir de design/tokens.json (copia do design system Vida).
// Uso: npm run tokens   (corre sozinho antes de dev e build)
import { readFileSync, writeFileSync } from "node:fs";

const tokens = JSON.parse(readFileSync(new URL("../design/tokens.json", import.meta.url), "utf8"));
const out = [];
const root = [];
const theme = [];      // cores: apontam para :root
const themeStatic = []; // valores literais (raios, sombras, fonte, tamanhos)
const utilities = [];

const first = tokens.color.themes[0].id;
const val = (t) => (typeof t.value === "string" ? t.value : t.value[first]);
const css = (v) => v.replace(/^\{(.+)\}$/, "var(--$1)");

// cores: variáveis em :root e utilitários do Tailwind (bg-brand, text-ink-muted, bg-primary...)
for (const t of tokens.color.tokens) {
  root.push(`  --${t.name}: ${css(val(t))};`);
  theme.push(`  --color-${t.name}: var(--${t.name});`);
}

// espaço: variáveis em :root; só os tamanhos com nome (tap, control, tabbar) viram utilitários (h-control, min-h-tap)
for (const t of tokens.spacing?.tokens ?? []) {
  if (/^space-\d+$/.test(t.name)) root.push(`  --${t.name}: ${t.value};`);
  else themeStatic.push(`  --spacing-${t.name}: ${t.value};`);
}

// raios: rounded-xs ... rounded-3xl, rounded-pill
for (const t of tokens.radius?.tokens ?? []) {
  themeStatic.push(`  --${t.name}: ${t.value};`);
}
root.push(`  --radius: var(--radius-xl);`); // compatibilidade com componentes shadcn gerados pela CLI

// sombras: shadow-fab
for (const t of tokens.shadow?.tokens ?? []) {
  themeStatic.push(`  --${t.name}: ${t.value};`);
}

// tipografia: font-sans e classes type-<estilo>
for (const [k, v] of Object.entries(tokens.type.families)) {
  themeStatic.push(`  --font-${k}: ${v};`);
}
for (const g of tokens.type.groups) {
  for (const s of g.styles) {
    const body = [
      `font-size: ${s.fontSize};`,
      `line-height: ${s.lineHeight};`,
      `font-weight: ${s.fontWeight};`,
      s.letterSpacing ? `letter-spacing: ${s.letterSpacing};` : "",
    ].filter(Boolean).join("\n  ");
    utilities.push(`@utility type-${s.name} {\n  ${body}\n}`);
  }
}

out.push("/* Gerado por scripts/build-tokens.mjs a partir de design/tokens.json. Não editar. */");
out.push(`:root {\n${root.join("\n")}\n}`);
out.push(`@theme inline {\n${theme.join("\n")}\n}`);
out.push(`@theme static {\n${themeStatic.join("\n")}\n}`);
out.push(utilities.join("\n\n"));
writeFileSync(new URL("../src/app/tokens.css", import.meta.url), out.join("\n\n") + "\n");
console.log(`tokens.css: ${tokens.color.tokens.length} cores, ${utilities.length} estilos de texto`);
