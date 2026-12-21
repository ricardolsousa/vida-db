import { getLocale, getTranslations } from "next-intl/server";

import { icons, type IconName } from "@/components/vida/icons";
import { ListRow } from "@/components/vida/list-row";
import type { Tone } from "@/components/vida/tones";
import { signedMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { TransactionListRow } from "@/types/finance";

// Columns TransactionRow needs; use it in the .select() of any list of transactions.
export const TRANSACTION_ROW_SELECT =
  "id, kind, amount, occurred_on, merchant, description, categories(name, icon, tone), accounts(name), entities(name)";

const isIcon = (s: string | null | undefined): s is IconName => !!s && s in icons;
const isTone = (s: string | null | undefined): s is Tone => !!s && ["ok", "warn", "info", "amber", "blue"].includes(s);

// One transaction in a list (Transactions screen, Finance summary): opens it for editing.
export async function TransactionRow({ row, href }: { row: TransactionListRow; href: string }) {
  const [t, locale] = await Promise.all([getTranslations("Transactions"), getLocale()]);
  const isTransfer = row.kind === "transfer";
  const cat = row.categories;
  const title = isTransfer
    ? (row.description ?? t("transfer"))
    : (row.merchant ?? row.description ?? cat?.name ?? t("noDescription"));
  const subtitle = isTransfer
    ? `${t("transfer")} · ${row.accounts?.name ?? ""}`
    : row.kind === "income"
      ? (cat?.name ?? row.accounts?.name)
      : [cat?.name ?? t("noCategory"), row.entities?.name].filter(Boolean).join(" · ");

  return (
    <ListRow
      href={href}
      icon={isIcon(cat?.icon) ? cat.icon : "coin"}
      tone={isTransfer ? "blue" : isTone(cat?.tone) ? cat.tone : "ok"}
      title={title}
      subtitle={subtitle}
      end={
        <span className={cn(row.kind === "income" && "text-brand", isTransfer && "text-muted-foreground")}>
          {signedMoney(Number(row.amount), locale)}
        </span>
      }
    />
  );
}
