"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { icons, type IconName } from "./icons";

const tabs: { href: string; label: string; icon: IconName }[] = [
  { href: "/", label: "Hoje", icon: "home" },
  { href: "/financas", label: "Finanças", icon: "coin" },
  { href: "/tarefas", label: "Tarefas", icon: "check" },
  { href: "/vida", label: "Vida", icon: "grid" },
];

// Quatro separadores fixos. Com `addHref` aparece o botão + coral ao centro (entrada rápida).
// Sem `addHref`, cada aba usa a sua entrada rápida (por agora só Finanças).
const quickAdd: Record<string, string> = { "/financas": "/financas/adicionar" };
export function TabBar({ addHref }: { addHref?: string }) {
  const path = usePathname();
  addHref ??= Object.entries(quickAdd).find(([tab]) => path.startsWith(tab))?.[1];
  const items = tabs.map((t) => {
    const active = t.href === "/" ? path === "/" : path.startsWith(t.href);
    const Icon = icons[t.icon];
    return (
      <li key={t.href} className="flex justify-center">
        <Link
          href={t.href}
          aria-current={active ? "page" : undefined}
          className={cn(
            "type-tab flex min-h-tap-target w-16 flex-col items-center gap-1 pt-2 outline-none focus-visible:ring-2 focus-visible:ring-ring",
            active ? "text-primary" : "text-muted-foreground",
          )}
        >
          <Icon className="size-5" aria-hidden />
          {t.label}
        </Link>
      </li>
    );
  });

  if (addHref) {
    const Plus = icons.plus;
    items.splice(
      2,
      0,
      <li key="add" className="flex justify-center">
        <Button asChild variant="fab" aria-label="Adicionar">
          <Link href={addHref}>
            <Plus className="size-[26px]" aria-hidden />
          </Link>
        </Button>
      </li>,
    );
  }

  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 border-t border-border bg-card pb-[env(safe-area-inset-bottom)]"
    >
      <ul className={cn("mx-auto grid max-w-md items-start px-2", addHref ? "grid-cols-5" : "grid-cols-4")}>{items}</ul>
    </nav>
  );
}
