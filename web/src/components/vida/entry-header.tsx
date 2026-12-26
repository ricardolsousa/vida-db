import Link from "next/link";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { LinkIcon } from "./pending";

// Title of an entry screen (add / edit, over the tab bar) with the close button back to `href`.
export function EntryHeader({ title, href }: { title: string; href: string }) {
  const t = useTranslations("Common");
  return (
    <header className="flex items-center justify-between">
      <h1 className="type-title-sm">{title}</h1>
      <Button asChild variant="ghost" size="icon" className="bg-card" aria-label={t("close")}>
        <Link href={href}>
          <LinkIcon icon="close" />
        </Link>
      </Button>
    </header>
  );
}
