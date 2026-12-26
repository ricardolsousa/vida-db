"use client";

import { useTranslations } from "next-intl";

import { ConfirmDeleteButton } from "@/components/vida/confirm-delete-button";
import { deleteTransaction } from "./actions";

// Two-tap delete for a transaction (a transfer deletes both sides).
export function DeleteTransactionButton({
  id,
  transfer = false,
  hidden,
  className,
}: {
  id: string;
  transfer?: boolean;
  hidden?: Record<string, string>;
  className?: string;
}) {
  const t = useTranslations("EditTransaction");
  return (
    <ConfirmDeleteButton
      action={deleteTransaction}
      id={id}
      hidden={hidden}
      className={className}
      labels={{ idle: transfer ? t("deleteTransfer") : t("delete"), armed: t("confirmDelete"), pending: t("deleting") }}
    />
  );
}
