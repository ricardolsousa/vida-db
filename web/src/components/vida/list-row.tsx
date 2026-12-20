import Link from "next/link";

import { cn } from "@/lib/utils";
import { icons, type IconName } from "./icons";
import { toneClass, type Tone } from "./tones";

// Quadrado de ícone de 40px com o tom do módulo.
export function Tile({ icon, tone = "ok", className }: { icon: IconName; tone?: Tone; className?: string }) {
  const Icon = icons[icon];
  return (
    <div className={cn("flex size-10 shrink-0 items-center justify-center rounded-md", toneClass[tone], className)}>
      <Icon className="size-5" aria-hidden />
    </div>
  );
}

export function ListRow({
  icon,
  tone,
  title,
  subtitle,
  end,
  href,
  className,
}: {
  icon?: IconName;
  tone?: Tone;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  end?: React.ReactNode;
  href?: string;
  className?: string;
}) {
  const body = (
    <>
      {icon && <Tile icon={icon} tone={tone} />}
      <div className="min-w-0 flex-1">
        <div className="type-headline truncate">{title}</div>
        {subtitle && <div className="type-caption truncate text-muted-foreground">{subtitle}</div>}
      </div>
      {end && <div className="shrink-0 text-[15px] font-bold">{end}</div>}
    </>
  );
  const cls = cn("flex min-h-tap-target items-center gap-3", className);
  return href ? (
    <Link href={href} className={cn(cls, "outline-none focus-visible:ring-2 focus-visible:ring-ring")}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}
