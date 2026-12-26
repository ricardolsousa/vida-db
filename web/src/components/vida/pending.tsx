"use client";

import { useLinkStatus } from "next/link";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { icons, type IconName } from "./icons";

// Spinning icon for anything waiting for the server. Still with reduced motion;
// the label next to it ("Saving…") or the hidden text says the same in words.
export function Spinner({ className = "size-5" }: { className?: string }) {
  const Icon = icons.spinner;
  return <Icon className={`${className} motion-safe:animate-spin`} aria-hidden />;
}

// Full-width submit button: disabled and with a spinner while the action runs.
export function SubmitButton({
  pending,
  disabled = false,
  label,
  pendingLabel,
}: {
  pending: boolean;
  disabled?: boolean;
  label: string;
  pendingLabel: string;
}) {
  return (
    <Button type="submit" disabled={disabled || pending} className="w-full">
      {pending && <Spinner />}
      {pending ? pendingLabel : label}
    </Button>
  );
}

// Inside a <Link>: shows `icon` normally and a spinner from the tap until the next page is
// on screen, so the person sees the tap registered even on a slow network.
export function LinkIcon({ icon, className = "size-5" }: { icon: IconName; className?: string }) {
  const { pending } = useLinkStatus();
  const t = useTranslations("Common");
  const Icon = icons[icon];
  return pending ? (
    <>
      <Spinner className={className} />
      <span className="sr-only">{t("loading")}</span>
    </>
  ) : (
    <Icon className={className} aria-hidden />
  );
}

// Inside a <Link>: the row's trailing content (an amount, a chevron), replaced by a spinner
// while the next page loads.
export function LinkPendingEnd({ children }: { children?: React.ReactNode }) {
  const { pending } = useLinkStatus();
  const t = useTranslations("Common");
  if (pending) {
    return (
      <span className="flex shrink-0 items-center text-muted-foreground">
        <Spinner />
        <span className="sr-only">{t("loading")}</span>
      </span>
    );
  }
  return children ? <div className="shrink-0 text-[15px] font-bold">{children}</div> : null;
}
