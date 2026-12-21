import { getTranslations } from "next-intl/server";

import { Card } from "@/components/ui/card";
import { ListRow } from "@/components/vida/list-row";

export default async function Finance() {
  const t = await getTranslations("Finance");
  return (
    <main className="space-y-4">
      <h1 className="type-title">{t("title")}</h1>
      <Card>
        <ListRow icon="coin" tone="ok" title={t("transactions")} subtitle={t("transactionsHint")} href="/finance/transactions" />
        <ListRow icon="coin" tone="ok" title={t("accounts")} subtitle={t("accountsHint")} href="/finance/accounts" />
      </Card>
      <p className="type-body text-muted-foreground">{t("comingSoon")}</p>
    </main>
  );
}
