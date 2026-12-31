"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { type IconName } from "./icons";
import { LinkIcon } from "./pending";

const tabs: { href: string; label: "today" | "finance" | "tasks" | "life" | "account"; icon: IconName }[] = [
  { href: "/", label: "today", icon: "home" },
  { href: "/finance", label: "finance", icon: "coin" },
  { href: "/tasks", label: "tasks", icon: "check" },
  { href: "/life", label: "life", icon: "grid" },
  { href: "/account", label: "account", icon: "person" },
];

// Five fixed tabs. With `addHref` the coral + button floats at the bottom right, above the bar
// (quick entry). Without `addHref`, each tab uses its own quick entry (Finance and Tasks).
// Screens with their own add field (the shopping list, a goal's page) show no + button.
// The most specific path comes first (the first match wins).
const quickAdd: Record<string, string> = {
  "/finance/budgets": "/finance/budgets/new",
  "/finance/recurring": "/finance/recurring/new",
  "/finance": "/finance/add",
  "/tasks/habits": "/tasks/habits/new",
  "/tasks/notes": "/tasks/notes/new",
  "/tasks": "/tasks/new",
  "/life/goals": "/life/goals/new",
};
const ownAdd = ["/tasks/shopping", "/life/goals/", "/finance/recurring/"]; // a goal's page has its own "put aside" form, a payment's its "mark as paid"
export function TabBar({ addHref }: { addHref?: string }) {
  const t = useTranslations("Nav");
  const path = usePathname();
  if (!ownAdd.some((p) => path.startsWith(p))) addHref ??= Object.entries(quickAdd).find(([tab]) => path.startsWith(tab))?.[1];
  const items = tabs.map((tab) => {
    const active = tab.href === "/" ? path === "/" : path.startsWith(tab.href);
    return (
      <li key={tab.href} className="flex justify-center">
        <Link
          href={tab.href}
          aria-current={active ? "page" : undefined}
          className={cn(
            "type-tab flex min-h-tap-target w-full max-w-16 flex-col items-center gap-1 pt-2 outline-none transition-[color,transform] duration-150 focus-visible:ring-2 focus-visible:ring-ring motion-safe:active:scale-90",
            active ? "text-primary" : "text-muted-foreground",
          )}
        >
          <LinkIcon icon={tab.icon} />
          {t(tab.label)}
        </Link>
      </li>
    );
  });

  return (
    <>
      {addHref && (
        // Same width as the screen content, so on wide screens the button stays by the content.
        <div className="pointer-events-none fixed inset-x-0 bottom-above-tab-bar z-10 mx-auto flex max-w-md justify-end px-5">
          <Button asChild variant="fab" className="pointer-events-auto" aria-label={t("add")}>
            <Link href={addHref}>
              <LinkIcon icon="plus" className="size-[26px]" />
            </Link>
          </Button>
        </div>
      )}
      <nav
        aria-label={t("main")}
        className="fixed inset-x-0 bottom-0 border-t border-border bg-card pb-safe-tab-bar"
      >
        <ul className="mx-auto grid max-w-md grid-cols-5 items-start px-2">{items}</ul>
      </nav>
    </>
  );
}
