import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";

import { ArchiveButton } from "@/app/(entry)/finance/accounts/archive-button";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { HeroCard } from "@/components/vida/hero-card";
import { ListRow } from "@/components/vida/list-row";
import { money } from "@/lib/format";
import { getHouseholdContext } from "@/lib/household";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function Accounts() {
  const [t, locale, supabase] = await Promise.all([getTranslations("Accounts"), getLocale(), createClient()]);
  await getHouseholdContext(supabase); // signed in (getUser); RLS limits rows to the household

  const [accounts, balances] = await Promise.all([
    supabase
      .from("accounts")
      .select("id, name, type, institution, last4, archived_at")
      .order("sort_order")
      .order("name"),
    supabase.from("v_account_balances").select("account_id, balance"),
  ]);
  if (accounts.error || balances.error) throw new Error("Could not load accounts.");

  // Balances are never stored: opening_balance + transactions, from the view.
  const balanceOf = new Map(balances.data.map((b) => [b.account_id, Number(b.balance ?? 0)]));
  const rows = accounts.data.map((a) => ({ ...a, balance: balanceOf.get(a.id) ?? 0 }));
  const active = rows.filter((a) => !a.archived_at);
  const archived = rows.filter((a) => a.archived_at);
  const total = active.reduce((s, a) => s + a.balance, 0);

  // "•• 4821 · Credit card · Bank": card digits first, so truncation hides the bank instead.
  const subtitle = (a: (typeof rows)[number]) =>
    [a.last4 && `•• ${a.last4}`, t(`types.${a.type}`), a.institution].filter(Boolean).join(" · ");

  return (
    <main className="space-y-4">
      <header>
        <p className="type-caption text-muted-foreground">{t("activeCount", { count: active.length })}</p>
        <h1 className="type-title">{t("title")}</h1>
      </header>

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

          <Card aria-labelledby="accounts-active" role="group">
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
