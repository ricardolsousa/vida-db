"use client";

import { useTranslations } from "next-intl";
import { useOptimistic, useTransition } from "react";

import { Checkbox } from "@/components/ui/checkbox";
import { setTaskDone } from "@/app/(entry)/tasks/actions";

// Round tick next to a task. Changes at once (optimistic) and saves in the background;
// if the save fails, the page refresh puts it back as it was.
export function TaskCheck({ id, title, done }: { id: string; title: string; done: boolean }) {
  const t = useTranslations("Tasks");
  const [checked, setChecked] = useOptimistic(done);
  const [, startTransition] = useTransition();

  return (
    <Checkbox
      checked={checked}
      aria-label={checked ? t("markNotDone", { title }) : t("markDone", { title })}
      className="mx-2 size-6"
      onCheckedChange={(value) =>
        startTransition(async () => {
          setChecked(value === true);
          await setTaskDone(id, value === true);
        })
      }
    />
  );
}
