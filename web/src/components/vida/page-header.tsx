import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { Button } from "@/components/ui/button";
import { icons } from "./icons";

// Screen title with an optional caption above it and, on screens one level down,
// a back button (to `backHref`) on the left. `end` holds actions on the right.
export async function PageHeader({
  title,
  caption,
  backHref,
  end,
}: {
  title: React.ReactNode;
  caption?: React.ReactNode;
  backHref?: string;
  end?: React.ReactNode;
}) {
  const t = await getTranslations("Common");
  const Back = icons.back;
  return (
    <header className="flex items-center gap-3">
      {backHref && (
        <Button asChild variant="ghost" size="icon" className="shrink-0 bg-card" aria-label={t("back")}>
          <Link href={backHref}>
            <Back aria-hidden />
          </Link>
        </Button>
      )}
      <div className="min-w-0 flex-1">
        {caption && <p className="type-caption truncate text-muted-foreground">{caption}</p>}
        <h1 className="type-title truncate">{title}</h1>
      </div>
      {end && <div className="flex shrink-0 items-center gap-1">{end}</div>}
    </header>
  );
}
