"use client";

import { useTranslations } from "next-intl";
import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/vida/pending";
import { cn } from "@/lib/utils";
import { archiveAccount, restoreAccount } from "./actions";

// "Archive account" on the edit screen, "Restore" on the archived list. Never a primary button.
export function ArchiveButton({
  id,
  name,
  mode,
  className,
}: {
  id: string;
  name: string;
  mode: "archive" | "restore";
  className?: string;
}) {
  const t = useTranslations("Accounts");
  const [state, action, pending] = useActionState(
    (mode === "archive" ? archiveAccount : restoreAccount).bind(null, id),
    null,
  );
  const restore = mode === "restore";

  return (
    <form action={action} className={cn("flex flex-col items-end gap-1", className)}>
      <Button
        type="submit"
        variant="secondary"
        size={restore ? "sm" : "default"}
        disabled={pending}
        aria-label={restore ? t("restoreLabel", { name }) : undefined}
        className={cn(!restore && "w-full")}
      >
        {pending && <Spinner />}
        {restore ? (pending ? t("restoring") : t("restore")) : pending ? t("form.archiving") : t("form.archive")}
      </Button>
      {state?.error && (
        <p role="alert" className="type-caption rounded-lg bg-coral-tint px-2 py-1 text-coral-ink">
          {state.error}
        </p>
      )}
    </form>
  );
}
