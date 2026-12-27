import { getTranslations } from "next-intl/server";

import { addShoppingItem, clearBought } from "@/app/(entry)/tasks/actions";
import { Card } from "@/components/ui/card";
import { ConfirmDeleteButton } from "@/components/vida/confirm-delete-button";
import { InlineAddForm } from "@/components/vida/inline-add-form";
import { ListRow } from "@/components/vida/list-row";
import { PageHeader } from "@/components/vida/page-header";
import { getHouseholdContext } from "@/lib/household";
import { findShoppingListId, QUANTITY_MAX, sectionOf, SHOPPING_SECTIONS } from "@/lib/shopping";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";
import { TaskCheck } from "../task-check";

export const dynamic = "force-dynamic";

type Item = { id: string; title: string; quantity: string | null; section: string | null; completed_at: string | null };

// The household's shopping list: add at the top, items to buy by aisle (shop order), ticked
// items at the bottom ("In the cart") with a button that clears them. Tap an item to edit it.
export default async function Shopping() {
  const [t, supabase] = await Promise.all([getTranslations("Tasks"), createClient()]);
  const [, listId] = await Promise.all([getHouseholdContext(supabase), findShoppingListId(supabase)]);

  let items: Item[] = [];
  if (listId) {
    const { data, error } = await supabase
      .from("tasks")
      .select("id, title, quantity, section, completed_at")
      .eq("list_id", listId)
      .order("created_at");
    if (error) throw new Error("Could not load the shopping list.");
    items = data;
  }
  const toBuy = items.filter((i) => !i.completed_at);
  const bought = items.filter((i) => i.completed_at);
  const sections = SHOPPING_SECTIONS.map((s) => ({ key: s, rows: toBuy.filter((i) => sectionOf(i.section) === s) })).filter(
    (s) => s.rows.length,
  );

  const row = (i: Item) => (
    <div key={i.id} className="flex items-center">
      <TaskCheck id={i.id} title={i.title} done={Boolean(i.completed_at)} />
      <ListRow
        href={`/tasks/shopping/${i.id}`}
        className="min-w-0 flex-1"
        title={<span className={cn(i.completed_at && "text-muted-foreground line-through")}>{i.title}</span>}
        end={i.quantity && <span className="type-caption text-muted-foreground">{i.quantity}</span>}
      />
    </div>
  );

  return (
    <main className="space-y-4">
      <PageHeader backHref="/tasks" caption={t("shopping.toBuy", { count: toBuy.length })} title={t("shopping.title")} />

      <Card variant="list">
        <InlineAddForm
          action={addShoppingItem}
          label={t("shopping.add")}
          placeholder={t("shopping.placeholder")}
          extra={{ name: "quantity", label: t("shopping.quantity"), placeholder: t("shopping.quantityPlaceholder"), maxLength: QUANTITY_MAX }}
        />
      </Card>

      {items.length === 0 && <p className="type-body text-muted-foreground">{t("shopping.empty")}</p>}

      {sections.map((s) => (
        <Card key={s.key} variant="list" role="group" aria-label={t(`shopping.sections.${s.key}`)}>
          <h2 className="type-caption px-2 pt-1.5 text-muted-foreground">{t(`shopping.sections.${s.key}`)}</h2>
          {s.rows.map(row)}
        </Card>
      ))}

      {listId && bought.length > 0 && (
        <>
          <Card variant="list" role="group" aria-label={t("shopping.inCart", { count: bought.length })}>
            <h2 className="type-caption px-2 pt-1.5 text-muted-foreground">{t("shopping.inCart", { count: bought.length })}</h2>
            {bought.map(row)}
          </Card>
          <ConfirmDeleteButton
            action={clearBought}
            id={listId}
            labels={{ idle: t("shopping.clear"), armed: t("shopping.confirmClear"), pending: t("shopping.clearing") }}
          />
        </>
      )}
    </main>
  );
}
