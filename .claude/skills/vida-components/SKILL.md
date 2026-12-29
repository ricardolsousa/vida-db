---
name: vida-components
description: Vida UI components and styles - Tailwind CSS v4, shadcn/ui, design system tokens, component catalogue (Button, Card, Badge, Progress, ListRow, TabBar, Keypad...). Use whenever creating or changing screens, components or styles.
---

# Vida · components and styles

Read `vida-base` first. The "Vida" design system (artifact) is the design source; this file explains how it is used in code.

## Pipeline
`design/tokens.json` → `npm run tokens` → `src/app/tokens.css` (imported by `globals.css`). Tailwind v4 has no `tailwind.config`: the theme lives in CSS. To change a colour, radius or type style, update `design/tokens.json` (from the design system) and run `npm run tokens` again.

## Available utilities
- Colours: Vida names (`bg-surface`, `bg-brand`, `text-ink`, `text-ink-muted`, `bg-brand-tint`, `text-coral-ink`…) and shadcn aliases (`bg-background`, `bg-card`, `bg-primary`, `bg-muted`, `text-muted-foreground`, `border-border`, `border-input`, `ring-ring`, `bg-destructive`).
- Radii: `rounded-xs|sm|md|lg|xl|2xl|3xl|pill` with Vida's values (`rounded-xl` = 18px, `rounded-2xl` = 20px).
- Sizes: `h-control-height` (56px), `min-h-tap-target` (44px), `h-tabbar-height`. Spacing: the standard Tailwind scale (`p-4` = 16px, `p-5` = 20px).
- Text: `type-display-xl`, `type-display`, `type-number`, `type-title`, `type-title-sm`, `type-headline`, `type-body`, `type-caption`, `type-label`, `type-tab`.
- `shadow-fab` (only on the + button).
- Safe areas (iPhone notch and home indicator), defined once in `globals.css`: `pt-safe` (top of a screen), `top-safe` (element pinned to the top), `pb-safe` (bottom of a screen without the tab bar), `pb-above-tab-bar` (content above the tab bar and the + button), `pb-safe-tab-bar` (inside the tab bar), `bottom-above-tab-bar` (the floating + button, 1rem above the tab bar; the TabBar renders it at the bottom right when the tab has a quick entry). Use these classes; never write `env(safe-area-inset-*)` in a component.

## Components (`src/components`)
| Use | Component |
|---|---|
| Button | `ui/button`: variant `default` (primary, 1 per screen), `secondary`, `outline`, `ghost`, `destructive`, `link`, `fab`; size `default`, `sm`, `icon`. `asChild` with `Link`. |
| Card | `ui/card`: `Card` (variant `default`, `hero`, `feature`, `list`) + `CardHeader/Title/Description/Content/Footer`. Use `list` for cards of tappable rows (`ListRow` with `href`): 8px gap, and other text inside uses `px-2` to line up. No negative margins |
| Status chip | `ui/badge`: variant `ok`, `warn`, `info`, `amber`, `blue` |
| Filters | `ui/toggle-group` (`type="single"`) |
| Progress bar | `ui/progress` (`tone`, `onHero`); `budgetTone(pct, warnAt)` from `ui/progress-tone` (usable in server components). One budget's row: `vida/budget-bar` (`BudgetBar`; `name`, `caption`, `pct`, `warnAt`) |
| Completed task | `ui/checkbox` |
| Segmented control | `ui/tabs` |
| Fields | `ui/input`, `ui/textarea`, `ui/label`, `ui/switch`, `vida/field-row` |
| List row | `vida/list-row` (`ListRow`; `icon` draws the tinted tile, `tone`, `href`) |
| Entry screen | `vida/entry-header` (`EntryHeader`; `title`, `href`): title + close button of add/edit screens. Fields: `FieldRow` + `fieldInput` class from `vida/field-row` (add a width for inputs). Errors: `vida/form-error` (`FormError`; `message`). Save: `SubmitButton` from `vida/pending` |
| Tick | `vida/done-check` (`DoneCheck`; `id`, `done`, `label`, `action(id, done)`): optimistic round tick; `TaskCheck` wraps it for tasks |
| Due chip | `vida/due-badge` (`DueBadge`; `days`, `date`, server): late = solid red "2 days ago", today/tomorrow coral, ≤ 14 days amber "In 5 days", later blue "12 Jan" (`dayMonth`) |
| Habit day | `vida/habit-day` (`HabitDay`; `label`, `done`, `today` ring, `off` muted, `ariaLabel`, `onClick` → 44px button) |
| Inline add | `vida/inline-add-form` (`InlineAddForm`; `action`, `label`, `placeholder`, optional `extra` short second field): one field + a + button, clears on success |
| Delete button | `vida/confirm-delete-button` (`ConfirmDeleteButton`; `action`, `id`, `hidden`, `labels`): two taps (arm, then delete), never the primary button |
| Page header | `vida/page-header` (`PageHeader`; `title`, `caption`, `backHref`, `end`). Screens one level below a tab (e.g. Finance → Accounts) pass `backHref` to the parent; entry screens over the tab bar keep the close (✕) button |
| Summary | `vida/hero-card` |
| Bottom bar | `vida/tab-bar` (`addHref` shows the central +) |
| Language | `vida/locale-switcher` (EN/PT) |
| Habits | `vida/habit-day` |
| Amount and keypad | `vida/keypad` (`Amount`, `Keypad`, `applyKey`) |
| Icons | `vida/icons` (design system names → lucide-react) · tones in `vida/tones` |
| Loading | `vida/pending`: `Spinner`, `LinkIcon` / `LinkPendingEnd` inside links, `SubmitButton` |
Visual catalogue in development: `/dev/ui`. Before creating a new component, check whether it already exists here.

## Rules
1. Reuse before creating. New domain components go in `vida/`; shadcn primitives in `ui/`.
2. Adding shadcn: `npx shadcn@latest add <name>` and review the generated file: semantic colours only, targets ≥ 44px, no borders/shadows (except fields and +), user-facing text through `useTranslations`/`getTranslations` with keys in both `messages/*.json`, `aria-label` on icon-only buttons. If it carries design weight, document it in the design system.
3. Variants with `cva`, classes with `cn()`. One primary button per screen. Don't nest cards.
4. Server Components by default; `"use client"` only where there is state or events (Tabs, Checkbox, Keypad, TabBar). Don't pass functions from Server to Client Components (use Server Actions or a client wrapper, like `dev/ui/keypad-demo.tsx`).
5. Entry screens (new expense/task, refuel, vault) open on top and hide the TabBar: keep them outside the `(app)` layout or use a `Drawer`.
6. Light theme only. shadcn's `accent` is not coral.
7. Design system changed? Update `design/tokens.json`, run `npm run tokens` and review `/dev/ui`.

## Checking a screen
`npm run dev`, open at 375px (Playwright or DevTools) **in both languages** (EN/PT switcher), check that longer texts don't break the layout, keyboard focus and contrast; `npx tsc --noEmit && npm run build`.
