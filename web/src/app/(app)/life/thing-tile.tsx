import Link from "next/link";

import { icons, type IconName } from "@/components/vida/icons";
import { toneClass, type Tone } from "@/components/vida/tones";

// A card in the Life grids (sections, cars, animals): tinted icon, title and a line below.
export function ThingTile({ href, icon, tone, title, subtitle }: { href: string; icon: IconName; tone: Tone; title: string; subtitle?: string | null }) {
  const Icon = icons[icon];
  return (
    <Link
      href={href}
      className="rounded-2xl bg-card p-3 outline-none transition-transform focus-visible:ring-2 focus-visible:ring-ring motion-safe:active:scale-[0.98]"
    >
      <span className={`flex size-9 items-center justify-center rounded-xl ${toneClass[tone]}`}>
        <Icon aria-hidden className="size-5" />
      </span>
      <div className="type-headline mt-2 truncate">{title}</div>
      {subtitle && <div className="type-caption truncate text-muted-foreground">{subtitle}</div>}
    </Link>
  );
}

// The dashed "Add …" card at the end of a grid.
export function AddTile({ href, label }: { href: string; label: string }) {
  const Plus = icons.plus;
  return (
    <Link
      href={href}
      className="flex min-h-24 flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-border text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <Plus aria-hidden className="size-5" />
      <span className="type-caption">{label}</span>
    </Link>
  );
}
