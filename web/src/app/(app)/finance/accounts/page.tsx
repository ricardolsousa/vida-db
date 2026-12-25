import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";

import { ArchiveButton } from "@/app/(entry)/finance/accounts/archive-button";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { HeroCard } from "@/components/vida/hero-card";
import { ListRow } from "@/components/vida/list-row";
import { PageHeader } from "@/components/vida/page-header";
import { money } from "@/lib/format";
import { activeTotal, loadAccountsWithBalances } from "@/lib/accounts";
import { getHouseholdContext } from "@/lib/household";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function Accounts() {
  const [t, locale, supabase] = await Promise.all([getTranslations("Accounts"), getLocale(), createClient()]);
  // In parallel: the context check (redirects if signed out) and the data (RLS limits it to the household).
  const [, rows] = await Promise.all([getHouseholdContext(supabase), loadAccountsWithBalances(supabase)]);
  const active = rows.filter((a) => !a.archived_at);
  const archived = rows.filter((a) => a.archived_at);
  const total = activeTotal(rows);

  // "•• 4821 · Credit card · Bank": card digits first, so truncation hides the bank instead.
  const subtitle = (a: (typeof rows)[number]) =>
    [a.last4 && `•• ${a.last4}`, t(`types.${a.type}`), a.institution].filter(Boolean).join(" · ");

  return (
    <main className="space-y-4">
      <PageHeader backHref="/finance" caption={t("activeCount", { count: active.length })} title={t("title")} />

      {active.length === 0 ? (
        <Card>
          <p className="type-body text-muted-foreground">{t("empty")}</p>
          <Button asChild className="w-full">
            <Link href="/finance/accounts/new">{t("createFirst")}</Link>
          </Button>
        </Card>
      ) : (
        <>
          <HeroCard label={t("total")} value={money(total, locale)} />

          <Card variant="list" aria-labelledby="accounts-active" role="group">
            <h2 id="accounts-active" className="sr-only">
              {t("active")}
            </h2>
            {active.map((a) => (
              <ListRow
                key={a.id}
                icon="coin"
                tone="ok"
                title={a.name}
                subtitle={subtitle(a)}
                href={`/finance/accounts/${a.id}`}
                end={money(a.balance, locale)}
              />
            ))}
          </Card>

          <Button asChild variant="secondary" className="w-full">
            <Link href="/finance/accounts/new">{t("add")}</Link>
          </Button>
        </>
      )}

      {archived.length > 0 && (
        <section aria-labelledby="accounts-archived" className="space-y-2">
          <h2 id="accounts-archived" className="type-caption text-muted-foreground">
            {t("archived")}
          </h2>
          <Card className="bg-card/60">
            {archived.map((a) => (
              <ListRow
                key={a.id}
                title={<span className="text-muted-foreground">{a.name}</span>}
                subtitle={`${t(`types.${a.type}`)} · ${money(a.balance, locale)}`}
                end={<ArchiveButton id={a.id} name={a.name} mode="restore" />}
              />
            ))}
          </Card>
        </section>
      )}
    </main>
  );
}
