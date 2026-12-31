"use client";

import { useTranslations } from "next-intl";

import { Card } from "@/components/ui/card";
import { ConfirmDeleteButton } from "@/components/vida/confirm-delete-button";
import { EntryHeader } from "@/components/vida/entry-header";
import { FieldRow, fieldInput } from "@/components/vida/field-row";
import { FormError } from "@/components/vida/form-error";
import { SubmitButton } from "@/components/vida/pending";
import { FUELS, type CarAttributes } from "@/lib/life";
import { useFormAction } from "@/lib/use-form-action";
import { archiveThing, createCar, updateCar } from "../actions";

// New car (no `id`) or edit one: name, make, model, year, plate, fuel; archive when editing.
export function CarForm({ id, name = "", attributes = {} }: { id?: string; name?: string; attributes?: CarAttributes }) {
  const t = useTranslations("Life");
  const [state, onSubmit, pending] = useFormAction(id ? updateCar.bind(null, id) : createCar);
  const text = (field: "name" | "make" | "model" | "plate", value: string | undefined, max: number, placeholder?: string) => (
    <FieldRow label={t(`car.${field}`)}>
      <input
        name={field}
        aria-label={t(`car.${field}`)}
        defaultValue={value ?? ""}
        placeholder={placeholder}
        required={field === "name"}
        maxLength={max}
        autoComplete="off"
        autoCapitalize={field === "plate" ? "characters" : undefined}
        className={`${fieldInput} w-44`}
      />
    </FieldRow>
  );

  return (
    <main className="flex flex-col gap-3.5">
      <EntryHeader title={id ? t("car.editTitle") : t("car.titleNew")} href={id ? `/life/cars/${id}` : "/life/cars"} />

      <form onSubmit={onSubmit} className="flex flex-col gap-3.5">
        <Card className="gap-0 py-1">
          {text("name", name, 60, t("car.namePlaceholder"))}
          {text("make", attributes.make, 40)}
          {text("model", attributes.model, 40)}
          <FieldRow label={t("car.year")}>
            <input
              name="year"
              type="number"
              inputMode="numeric"
              aria-label={t("car.year")}
              defaultValue={attributes.year ?? ""}
              min={1900}
              max={2100}
              className={`${fieldInput} w-20`}
            />
          </FieldRow>
          {text("plate", attributes.plate, 15)}
          <FieldRow label={t("car.fuel")}>
            <select name="fuel" aria-label={t("car.fuel")} defaultValue={attributes.fuel ?? ""} className={fieldInput}>
              <option value="">—</option>
              {FUELS.map((f) => (
                <option key={f} value={f}>
                  {t(`fuels.${f}`)}
                </option>
              ))}
            </select>
          </FieldRow>
        </Card>
        <FormError message={state?.error} />
        <SubmitButton pending={pending} label={id ? t("car.save") : t("car.create")} pendingLabel={t("car.saving")} />
      </form>

      {id && (
        <>
          <p className="type-caption px-1 text-muted-foreground">{t("car.archiveHint")}</p>
          <ConfirmDeleteButton
            action={archiveThing}
            id={id}
            labels={{ idle: t("car.archive"), armed: t("car.confirmArchive"), pending: t("car.archiving") }}
          />
        </>
      )}
    </main>
  );
}
