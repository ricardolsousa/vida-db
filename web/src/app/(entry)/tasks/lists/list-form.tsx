"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDeleteButton } from "@/components/vida/confirm-delete-button";
import { FieldRow } from "@/components/vida/field-row";
import { LinkIcon, Spinner } from "@/components/vida/pending";
import { useFormAction } from "@/lib/use-form-action";
import { deleteList, updateList } from "../actions";

// Rename or delete a list. Deleting moves its tasks to the inbox.
export function ListForm({ id, name }: { id: string; name: string }) {
  const t = useTranslations("Tasks");
  const tc = useTranslations("Common");
  const [state, onSubmit, pending] = useFormAction(updateList.bind(null, id));

  return (
    <main className="flex flex-col gap-3.5">
      <header className="flex items-center justify-between">
        <h1 className="type-title-sm">{t("lists.editTitle")}</h1>
        <Button asChild variant="ghost" size="icon" className="bg-card" aria-label={tc("close")}>
          <Link href="/tasks/lists">
            <LinkIcon icon="close" />
          </Link>
        </Button>
      </header>

      <form onSubmit={onSubmit} className="flex flex-col gap-3.5">
        <Card className="gap-0 py-1">
          <FieldRow label={t("lists.name")}>
            <input
              name="name"
              aria-label={t("lists.name")}
              defaultValue={name}
              required
              maxLength={60}
              autoComplete="off"
              className="min-h-tap-target w-48 max-w-[13rem] truncate rounded-sm bg-transparent text-right outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </FieldRow>
        </Card>
        {state?.error && (
          <p role="alert" className="type-body rounded-xl bg-coral-tint px-3 py-2 text-coral-ink">
            {state.error}
          </p>
        )}
        <Button type="submit" disabled={pending} className="w-full">
          {pending && <Spinner />}
          {pending ? t("form.saving") : t("form.save")}
        </Button>
      </form>

      <p className="type-caption px-1 text-muted-foreground">{t("lists.deleteHint")}</p>
      <ConfirmDeleteButton
        action={deleteList}
        id={id}
        labels={{ idle: t("lists.delete"), armed: t("form.confirmDelete"), pending: t("form.deleting") }}
      />
    </main>
  );
}
