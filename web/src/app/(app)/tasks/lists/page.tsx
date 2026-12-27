import { notFound } from "next/navigation";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { createList } from "@/app/(entry)/tasks/actions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { InlineAddForm } from "@/components/vida/inline-add-form";
import { ListRow } from "@/components/vida/list-row";
import { PageHeader } from "@/components/vida/page-header";
import { LinkIcon } from "@/components/vida/pending";
import { getHouseholdContext } from "@/lib/household";
import { createClient } from "@/lib/supabase/server";
import { LISTS_ENABLED, loadTaskLists } from "@/lib/task-lists";

export const dynamic = "force-dynamic";

// The inbox and the household's lists, each with its open tasks; tap one to see its tasks,
// the pencil to rename or delete it. New lists are added at the bottom.
export default async function TaskLists() {
  if (!LISTS_ENABLED) notFound(); // lists are paused (see lib/task-lists.ts)
  const [t, supabase] = await Promise.all([getTranslations("Tasks"), createClient()]);
  const [, lists, open] = await Promise.all([
    getHouseholdContext(supabase),
    loadTaskLists(supabase),
    supabase.from("tasks").select("list_id").is("completed_at", null).is("parent_id", null),
  ]);
  if (open.error) throw new Error("Could not load tasks.");
  const count = (listId: string | null) => open.data.filter((r) => r.list_id === listId).length;

  return (
    <main className="space-y-4">
      <PageHeader backHref="/tasks" title={t("lists.title")} />
      <Card variant="list">
        <ListRow
          icon="list"
          tone="ok"
          href="/tasks?view=all&list=inbox"
          title={t("inbox")}
          subtitle={t("openCount", { count: count(null) })}
        />
        {lists.map((l) => (
          <div key={l.id} className="flex items-center gap-1">
            <ListRow
              icon="list"
              tone="blue"
              href={`/tasks?view=all&list=${l.id}`}
              className="min-w-0 flex-1"
              title={l.name}
              subtitle={t("openCount", { count: count(l.id) })}
            />
            <Button asChild variant="ghost" size="icon" aria-label={t("lists.edit", { name: l.name })}>
              <Link href={`/tasks/lists/${l.id}`}>
                <LinkIcon icon="edit" />
              </Link>
            </Button>
          </div>
        ))}
        <InlineAddForm action={createList} label={t("lists.add")} placeholder={t("lists.placeholder")} maxLength={60} />
      </Card>
    </main>
  );
}
