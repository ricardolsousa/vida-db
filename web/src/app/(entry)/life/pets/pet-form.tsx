"use client";

import { useTranslations } from "next-intl";

import { Card } from "@/components/ui/card";
import { ConfirmDeleteButton } from "@/components/vida/confirm-delete-button";
import { EntryHeader } from "@/components/vida/entry-header";
import { FieldRow, fieldInput } from "@/components/vida/field-row";
import { FormError } from "@/components/vida/form-error";
import { SubmitButton } from "@/components/vida/pending";
import { SPECIES, type PetAttributes } from "@/lib/life";
import { useFormAction } from "@/lib/use-form-action";
import { archiveThing, createPet, deletePet, updatePet } from "../actions";

// New animal (no `id`) or edit one: name, species, breed, birth date, microchip; archive or delete when editing.
export function PetForm({ id, name = "", attributes = {} }: { id?: string; name?: string; attributes?: PetAttributes }) {
  const t = useTranslations("Life");
  const [state, onSubmit, pending] = useFormAction(id ? updatePet.bind(null, id) : createPet);
  const text = (field: "name" | "breed" | "chip", value: string | undefined, max: number, placeholder?: string) => (
    <FieldRow label={t(`pet.${field}`)}>
      <input
        name={field}
        aria-label={t(`pet.${field}`)}
        defaultValue={value ?? ""}
        placeholder={placeholder}
        required={field === "name"}
        maxLength={max}
        autoComplete="off"
        inputMode={field === "chip" ? "numeric" : undefined}
        className={`${fieldInput} w-44`}
      />
    </FieldRow>
  );

  return (
    <main className="flex flex-col gap-3.5">
      <EntryHeader title={id ? t("pet.editTitle") : t("pet.titleNew")} href={id ? `/life/pets/${id}` : "/life/pets"} />

      <form onSubmit={onSubmit} className="flex flex-col gap-3.5">
        <Card className="gap-0 py-1">
          {text("name", name, 60, t("pet.namePlaceholder"))}
          <FieldRow label={t("pet.species")}>
            <select name="species" aria-label={t("pet.species")} defaultValue={attributes.species ?? ""} className={fieldInput}>
              <option value="">—</option>
              {SPECIES.map((s) => (
                <option key={s} value={s}>
                  {t(`species.${s}`)}
                </option>
              ))}
            </select>
          </FieldRow>
          {text("breed", attributes.breed, 40)}
          <FieldRow label={t("pet.birthDate")}>
            <input
              type="date"
              name="birth_date"
              aria-label={t("pet.birthDate")}
              defaultValue={attributes.birth_date ?? ""}
              className={fieldInput}
            />
          </FieldRow>
          {text("chip", attributes.chip, 30)}
        </Card>
        <FormError message={state?.error} />
        <SubmitButton pending={pending} label={id ? t("pet.save") : t("pet.create")} pendingLabel={t("pet.saving")} />
      </form>

      {id && (
        <>
          <p className="type-caption px-1 text-muted-foreground">{t("pet.archiveHint")}</p>
          <ConfirmDeleteButton
            action={archiveThing}
            id={id}
            labels={{ idle: t("pet.archive"), armed: t("pet.confirmArchive"), pending: t("pet.archiving") }}
          />
          <p className="type-caption px-1 text-muted-foreground">{t("pet.deleteHint")}</p>
          <ConfirmDeleteButton
            action={deletePet}
            id={id}
            labels={{ idle: t("pet.delete"), armed: t("pet.confirmDelete"), pending: t("pet.deleting") }}
          />
        </>
      )}
    </main>
  );
}
