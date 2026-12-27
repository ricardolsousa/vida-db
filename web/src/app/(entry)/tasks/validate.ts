import { getTranslations } from "next-intl/server";

// Validation shared by the Tasks tab's Server Actions (tasks, lists, shopping, habits).
// Not a "use server" module, so it can export plain functions.

export const errors = () => getTranslations("Tasks.errors");
export type Errors = Awaited<ReturnType<typeof errors>>;

// Required one-line text (inner spaces collapsed) of at most `max` characters.
export function requiredText(
  t: Errors,
  value: string,
  empty: "title" | "listName" | "habitName",
  max: number,
): { error: string } | { text: string } {
  const text = value.replace(/\s+/g, " ");
  if (!text) return { error: t(empty) };
  if (text.length > max) return { error: t("titleTooLong", { max }) };
  return { text };
}
