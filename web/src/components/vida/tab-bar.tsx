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

// Five fixed tabs. With `addHref` the coral + button appears in the middle (quick entry).
// Without `addHref`, each tab uses its own quick entry (for now only Finance has one).
const quickAdd: Record<string, string> = { "/finance": "/finance/add" };
export function TabBar({ addHref }: { addHref?: string }) {
  const t = useTranslations("Nav");
  const path = usePathname();
  addHref ??= Object.entries(quickAdd).find(([tab]) => path.startsWith(tab))?.[1];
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

  if (addHref) {
    items.splice(
      2,
      0,
      <li key="add" className="flex justify-center">
        <Button asChild variant="fab" aria-label={t("add")}>
          <Link href={addHref}>
            <LinkIcon icon="plus" className="size-[26px]" />
          </Link>
        </Button>
      </li>,
    );
  }

  return (
    <nav
      aria-label={t("main")}
      className="fixed inset-x-0 bottom-0 border-t border-border bg-card pb-safe-tab-bar"
    >
      <ul className={cn("mx-auto grid max-w-md items-start px-2", addHref ? "grid-cols-6" : "grid-cols-5")}>{items}</ul>
    </nav>
  );
}
