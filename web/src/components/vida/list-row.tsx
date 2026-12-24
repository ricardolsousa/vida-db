import Link from "next/link";

import { cn } from "@/lib/utils";
import { LinkPendingEnd } from "./pending";
import { icons, type IconName } from "./icons";
import { toneClass, type Tone } from "./tones";

// 40px icon square in the module's tone.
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
    </>
  );
  const endBox = end && <div className="shrink-0 text-[15px] font-bold">{end}</div>;
  const cls = "flex items-center gap-3";
  return href ? (
    <Link
      href={href}
      // Pressed state: the row highlights under the finger (iOS shows nothing by default here).
      // The highlight reaches 8px beyond the content sideways and 6px above and below (negative
      // margins, min-h-14 = 44px + 12px), so it does not hug the icon and the list keeps its spacing.
      className={cn(
        cls,
        "-mx-2 -my-1.5 min-h-14 rounded-lg px-2 py-1.5 outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring active:bg-muted",
        className,
      )}
    >
      {body}
      <LinkPendingEnd>{end}</LinkPendingEnd>
    </Link>
  ) : (
    <div className={cn(cls, "min-h-tap-target", className)}>
      {body}
      {endBox}
    </div>
  );
}
