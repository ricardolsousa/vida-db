import { getTranslations } from "next-intl/server";

import { TaskCheck } from "@/app/(app)/tasks/task-check";
import { Card } from "@/components/ui/card";
import { InlineAddForm } from "@/components/vida/inline-add-form";
import { ListRow } from "@/components/vida/list-row";
import { cn } from "@/lib/utils";
import { addSubtask } from "./actions";

type Subtask = { id: string; title: string; completed_at: string | null };

// Subtasks of a task: tick them here, tap one to edit it, add new ones at the bottom.
export async function Subtasks({ parentId, rows }: { parentId: string; rows: Subtask[] }) {
  const t = await getTranslations("Tasks");
  const done = rows.filter((r) => r.completed_at).length;
  return (
    <section aria-labelledby="subtasks-title" className="space-y-2">
      <h2 id="subtasks-title" className="type-headline px-1">
        {t("subtasks.title")}
        {rows.length > 0 && <span className="type-caption ml-2 text-muted-foreground">{t("subtasks.progress", { done, total: rows.length })}</span>}
      </h2>
      <Card variant="list">
        {rows.map((s) => (
          <div key={s.id} className="flex items-center">
            <TaskCheck id={s.id} title={s.title} done={Boolean(s.completed_at)} />
            <ListRow
              href={`/tasks/${s.id}`}
              className="min-w-0 flex-1"
              title={<span className={cn(s.completed_at && "text-muted-foreground line-through")}>{s.title}</span>}
            />
          </div>
        ))}
        <InlineAddForm action={addSubtask.bind(null, parentId)} label={t("subtasks.add")} placeholder={t("subtasks.placeholder")} />
      </Card>
    </section>
  );
}
