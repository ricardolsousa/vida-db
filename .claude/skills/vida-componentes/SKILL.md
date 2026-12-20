---
name: vida-componentes
description: Componentes de UI e estilos da Vida - Tailwind CSS v4, shadcn/ui, tokens do design system, catálogo de componentes (Button, Card, Badge, Progress, ListRow, TabBar, Keypad...). Usar sempre que for criar ou alterar ecrãs, componentes ou estilos.
---

# Vida · componentes e estilos

Ler antes `vida-base`. Design system "Vida" (artefacto) é a fonte de desenho; este ficheiro diz como se usa no código.

## Pipeline
`design/tokens.json` → `npm run tokens` → `src/app/tokens.css` (importado por `globals.css`). Tailwind v4 não tem `tailwind.config`: o tema vive no CSS. Para mudar uma cor/raio/tipo, atualizar `design/tokens.json` (vindo do design system) e voltar a correr `npm run tokens`.

## Utilitários que existem
- Cores: nomes Vida (`bg-surface`, `bg-brand`, `text-ink`, `text-ink-muted`, `bg-brand-tint`, `text-coral-ink`…) e aliases shadcn (`bg-background`, `bg-card`, `bg-primary`, `bg-muted`, `text-muted-foreground`, `border-border`, `border-input`, `ring-ring`, `bg-destructive`).
- Raios: `rounded-xs|sm|md|lg|xl|2xl|3xl|pill` com os valores da Vida (`rounded-xl` = 18px, `rounded-2xl` = 20px).
- Tamanhos: `h-control-height` (56px), `min-h-tap-target` (44px), `h-tabbar-height`. Espaço: escala normal do Tailwind (`p-4` = 16px, `p-5` = 20px).
- Texto: `type-display-xl`, `type-display`, `type-number`, `type-title`, `type-title-sm`, `type-headline`, `type-body`, `type-caption`, `type-label`, `type-tab`.
- `shadow-fab` (só no botão +).

## Componentes (`src/components`)
| Uso | Componente |
|---|---|
| Botão | `ui/button`: variant `default` (primário, 1 por ecrã), `secondary`, `outline`, `ghost`, `destructive`, `link`, `fab`; size `default`, `sm`, `icon`. `asChild` com `Link`. |
| Cartão | `ui/card`: `Card` (variant `default`, `hero`, `feature`) + `CardHeader/Title/Description/Content/Footer` |
| Chip de estado | `ui/badge`: variant `ok`, `warn`, `info`, `amber`, `blue` |
| Filtros | `ui/toggle-group` (`type="single"`) |
| Barra de progresso | `ui/progress` (`tone`, `onHero`, `progressTone(pct)`) |
| Tarefa concluída | `ui/checkbox` |
| Controlo segmentado | `ui/tabs` |
| Campos | `ui/input`, `ui/textarea`, `ui/label`, `ui/switch`, `vida/field-row` |
| Linha de lista | `vida/list-row` (`ListRow`, `Tile`; `icon`, `tone`, `href`) |
| Resumo | `vida/hero-card` |
| Barra inferior | `vida/tab-bar` (`addHref` mostra o + central) |
| Hábitos | `vida/habit-day` |
| Valor e teclado | `vida/keypad` (`Amount`, `Keypad`, `applyKey`) |
| Ícones | `vida/icons` (nomes do DS → lucide-react) · tons em `vida/tones` |
| Carregamento | `ui/skeleton` |
Catálogo visual em desenvolvimento: `/dev/ui`. Antes de criar um componente novo, ver se já existe aqui.

## Regras
1. Reutilizar antes de criar. Componente novo de domínio vai em `vida/`; primitivas shadcn em `ui/`.
2. Acrescentar shadcn: `npx shadcn@latest add <nome>` e rever o ficheiro gerado: só cores semânticas, alvos ≥ 44px, sem bordas/sombras (exceto campos e +), texto pt-PT, `aria-label` em botões só de ícone. Se tiver peso de desenho, documentar no design system.
3. Variantes com `cva`, classes com `cn()`. Um primário por ecrã. Não aninhar cartões.
4. Server Components por defeito; `"use client"` só onde há estado/eventos (Tabs, Checkbox, Keypad, TabBar). Não passar funções de Server para Client Components (usar Server Actions ou um wrapper cliente, como `dev/ui/keypad-demo.tsx`).
5. Ecrãs de entrada (nova despesa/tarefa, abastecimento, cofre) abrem por cima e escondem a TabBar: ficar fora do layout `(app)` ou usar `Drawer`.
6. Só tema claro. `accent` do shadcn não é o coral.
7. Mudou o design system? Atualizar `design/tokens.json`, correr `npm run tokens` e rever `/dev/ui`.

## Verificar um ecrã
`npm run dev`, abrir a 390px (Playwright ou DevTools), conferir foco por teclado e contraste; `npx tsc --noEmit && npm run build`.
