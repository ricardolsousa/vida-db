"use client";

import { useTranslations } from "next-intl";

import { Card } from "@/components/ui/card";
import { ConfirmDeleteButton } from "@/components/vida/confirm-delete-button";
import { EntryHeader } from "@/components/vida/entry-header";
import { FieldRow, fieldInput } from "@/components/vida/field-row";
import { FormError } from "@/components/vida/form-error";
import { SubmitButton } from "@/components/vida/pending";
import { QUANTITY_MAX, SHOPPING_SECTIONS, type ShoppingSection } from "@/lib/shopping";
import { useFormAction } from "@/lib/use-form-action";
import { deleteShoppingItem, updateShoppingItem } from "../actions";

// Edit a shopping item: name, quantity and aisle; or delete it.
export function ShoppingItemForm({
  id,
  title,
  quantity,
  section,
}: {
  id: string;
  title: string;
  quantity: string;
  section: ShoppingSection;
}) {
  const t = useTranslations("Tasks");
  const [state, onSubmit, pending] = useFormAction(updateShoppingItem.bind(null, id));

  return (
    <main className="flex flex-col gap-3.5">
      <EntryHeader title={t("shopping.editTitle")} href="/tasks/shopping" />

      <form onSubmit={onSubmit} className="flex flex-col gap-3.5">
        <Card className="gap-0 py-1">
          <FieldRow label={t("shopping.name")}>
            <input
              name="title"
              aria-label={t("shopping.name")}
              defaultValue={title}
              required
              maxLength={200}
              autoComplete="off"
              className={`${fieldInput} w-48`}
            />
          </FieldRow>
          <FieldRow label={t("shopping.quantity")}>
            <input
              name="quantity"
              aria-label={t("shopping.quantity")}
              defaultValue={quantity}
              placeholder={t("form.notesPlaceholder")}
              maxLength={QUANTITY_MAX}
              autoComplete="off"
              className={`${fieldInput} w-32`}
            />
          </FieldRow>
          <FieldRow label={t("shopping.section")}>
            <select name="section" aria-label={t("shopping.section")} defaultValue={section} className={fieldInput}>
              {SHOPPING_SECTIONS.map((s) => (
                <option key={s} value={s}>
                  {t(`shopping.sections.${s}`)}
                </option>
              ))}
            </select>
          </FieldRow>
        </Card>
        <FormError message={state?.error} />
        <SubmitButton pending={pending} label={t("form.save")} pendingLabel={t("form.saving")} />
      </form>

      <ConfirmDeleteButton
        action={deleteShoppingItem}
        id={id}
        labels={{ idle: t("shopping.delete"), armed: t("form.confirmDelete"), pending: t("form.deleting") }}
      />
    </main>
  );
}
