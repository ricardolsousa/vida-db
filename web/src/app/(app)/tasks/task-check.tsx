"use client";

import { useTranslations } from "next-intl";

import { setTaskDone } from "@/app/(entry)/tasks/actions";
import { DoneCheck } from "@/components/vida/done-check";

// The tick next to a task.
export function TaskCheck({ id, title, done }: { id: string; title: string; done: boolean }) {
  const t = useTranslations("Tasks");
  return (
    <DoneCheck id={id} done={done} label={done ? t("markNotDone", { title }) : t("markDone", { title })} action={setTaskDone} />
  );
}
