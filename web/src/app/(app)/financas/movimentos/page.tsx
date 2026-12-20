import Link from "next/link";
import { Suspense } from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { icons, type IconName } from "@/components/vida/icons";
import { ListRow } from "@/components/vida/list-row";
import type { Tone } from "@/components/vida/tones";
import { dayLabel, monthInfo, signedMoney, todayIn } from "@/lib/format";
import { getHouseholdContext } from "@/lib/household";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";
import { TipoFilter, type Tipo } from "./filter";

export const dynamic = "force-dynamic";

const MAX_ROWS = 500; // por mês; chega para uso pessoal

const isIcon = (s: string | null | undefined): s is IconName => !!s && s in icons;
const isTone = (s: string | null | undefined): s is Tone => !!s && ["ok", "warn", "info", "amber", "blue"].includes(s);

export default async function Movimentos({
  searchParams,
}: {
  searchParams: Promise<{ tipo?: string; mes?: string }>;
}) {
  const sp = await searchParams;
  const tipo: Tipo = sp.tipo === "despesas" || sp.tipo === "receitas" ? sp.tipo : "todos";

  const supabase = await createClient();
  const { timezone } = await getHouseholdContext(supabase);
  const today = todayIn(timezone);
  const currentMonth = today.slice(0, 7);
  const mes = sp.mes && /^\d{4}-(0[1-9]|1[0-2])$/.test(sp.mes) && sp.mes <= currentMonth ? sp.mes : currentMonth;
  const month = monthInfo(mes);

  let query = supabase
    .from("transactions")
    .select(
      "id, kind, amount, occurred_on, merchant, description, categories(name, icon, tone), accounts(name), entities(name)",
      { count: "exact" },
    )
    .gte("occurred_on", month.start)
    .lt("occurred_on", month.end)
    .order("occurred_on", { ascending: false })
    .order("created_at", { ascending: false })
    .range(0, MAX_ROWS - 1);
  if (tipo === "despesas") query = query.eq("kind", "expense");
  if (tipo === "receitas") query = query.eq("kind", "income");

  const { data, count, error } = await query;
  if (error) throw new Error("Não foi possível carregar os movimentos.");

  // Agrupar por dia (já vem ordenado).
  const days: { date: string; rows: typeof data }[] = [];
  for (const t of data) {
    const last = days.at(-1);
    if (last?.date === t.occurred_on) last.rows.push(t);
    else days.push({ date: t.occurred_on, rows: [t] });
  }

  const total = count ?? data.length;
  const qs = (m: string) => {
    const p = new URLSearchParams();
    if (tipo !== "todos") p.set("tipo", tipo);
    if (m !== currentMonth) p.set("mes", m);
    const s = p.toString();
    return s ? `?${s}` : "";
  };
  const monthTitle = mes.slice(0, 4) === currentMonth.slice(0, 4) ? month.name : month.nameWithYear;

  return (
    <main className="space-y-4">
      <header>
        <p className="type-caption text-muted-foreground">
          {monthTitle} · {total} {total === 1 ? "registo" : "registos"}
        </p>
        <h1 className="type-title">Movimentos</h1>
      </header>

      <Suspense>
        <TipoFilter value={tipo} />
      </Suspense>

      {days.length === 0 ? (
        <Card>
          <p className="type-body text-muted-foreground">
            {tipo === "todos" ? "Sem movimentos neste mês." : `Sem ${tipo} neste mês.`}
          </p>
        </Card>
      ) : (
        days.map((day) => (
          <Card key={day.date} aria-labelledby={`d-${day.date}`} role="group">
            <h2 id={`d-${day.date}`} className="type-caption text-muted-foreground">
              {dayLabel(day.date, today)}
            </h2>
            {day.rows.map((t) => {
              const amount = Number(t.amount);
              const isTransfer = t.kind === "transfer";
              const cat = t.categories;
              const title = isTransfer
                ? (t.description ?? "Transferência")
                : (t.merchant ?? t.description ?? cat?.name ?? "Sem descrição");
              const subtitle = isTransfer
                ? `Transferência · ${t.accounts?.name ?? ""}`
                : t.kind === "income"
                  ? (cat?.name ?? t.accounts?.name)
                  : [cat?.name ?? "Sem categoria", t.entities?.name].filter(Boolean).join(" · ");
              return (
                <ListRow
                  key={t.id}
                  icon={isIcon(cat?.icon) ? cat.icon : "coin"}
                  tone={isTransfer ? "blue" : isTone(cat?.tone) ? cat.tone : "ok"}
                  title={title}
                  subtitle={subtitle}
                  end={
                    <span className={cn(t.kind === "income" && "text-brand", isTransfer && "text-muted-foreground")}>
                      {signedMoney(amount)}
                    </span>
                  }
                />
              );
            })}
          </Card>
        ))
      )}

      {total > data.length && (
        <p className="type-caption text-center text-muted-foreground">
          A mostrar os {data.length} mais recentes de {total}.
        </p>
      )}

      <nav aria-label="Outros meses" className="flex gap-2">
        <Button asChild variant="secondary" size="sm" className="flex-1">
          <Link href={`/financas/movimentos${qs(month.prev)}`}>‹ {monthInfo(month.prev).name}</Link>
        </Button>
        {mes < currentMonth && (
          <Button asChild variant="secondary" size="sm" className="flex-1">
            <Link href={`/financas/movimentos${qs(month.next)}`}>{monthInfo(month.next).name} ›</Link>
          </Button>
        )}
      </nav>
    </main>
  );
}
