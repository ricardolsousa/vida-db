"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { FieldRow } from "@/components/vida/field-row";
import { icons } from "@/components/vida/icons";
import { Amount, applyKey, Keypad, type KeypadKey } from "@/components/vida/keypad";
import type { Database } from "@/lib/database.types";
import { parseAmount } from "@/lib/format";
import { addTransaction } from "./actions";

type Kind = "expense" | "income" | "transfer";
type EntityKind = Database["public"]["Enums"]["entity_kind"];

type Account = { id: string; name: string; type: Database["public"]["Enums"]["account_type"]; last4: string | null };
type Category = { id: string; name: string; kind: Database["public"]["Enums"]["category_kind"]; entity_kind: EntityKind | null };
type Entity = { id: string; name: string; kind: EntityKind };

const TITLES: Record<Kind, string> = { expense: "Nova despesa", income: "Nova receita", transfer: "Nova transferência" };
const SUBMIT: Record<Kind, string> = { expense: "Guardar despesa", income: "Guardar receita", transfer: "Transferir" };

const accountLabel = (a: Account) => (a.last4 ? `${a.name} •• ${a.last4}` : a.name);

// Campo nativo (select/date) alinhado à direita dentro de uma FieldRow.
const nativeField =
  "min-h-tap-target max-w-[13rem] truncate rounded-sm bg-transparent text-right outline-none focus-visible:ring-2 focus-visible:ring-ring";

export function AddTransactionForm({
  initialKind,
  today,
  accounts,
  categories,
  entities,
}: {
  initialKind: Kind;
  today: string;
  accounts: Account[];
  categories: Category[];
  entities: Entity[];
}) {
  const [state, action, pending] = useActionState(addTransaction, null);
  const [kind, setKind] = useState<Kind>(initialKind);
  const [amount, setAmount] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [entityId, setEntityId] = useState("");
  const [entityTouched, setEntityTouched] = useState(false);
  const [accountId, setAccountId] = useState(accounts[0]?.id ?? "");
  const [toAccountId, setToAccountId] = useState(accounts[1]?.id ?? "");

  const press = (k: KeypadKey) => setAmount((v) => applyKey(v, k));

  // Teclado físico (computador): dígitos, vírgula/ponto e apagar.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.metaKey || e.ctrlKey || e.altKey || t?.closest("input, select, textarea")) return;
      if (/^\d$/.test(e.key)) press(e.key as KeypadKey);
      else if (e.key === "," || e.key === ".") press(",");
      else if (e.key === "Backspace") press("back");
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const shownCategories = categories.filter((c) => c.kind === (kind === "income" ? "income" : "expense"));

  function chooseKind(k: Kind) {
    setKind(k);
    setCategoryId(""); // as categorias de despesa e receita são diferentes
  }

  // A categoria sugere a entidade (Carro → o único veículo), se o utilizador ainda não escolheu.
  function chooseCategory(id: string) {
    setCategoryId(id);
    if (entityTouched) return;
    const ek = categories.find((c) => c.id === id)?.entity_kind;
    const matches = ek ? entities.filter((e) => e.kind === ek) : [];
    setEntityId(matches.length === 1 ? matches[0].id : "");
  }

  const valid = parseAmount(amount) !== null && !!accountId && (kind !== "transfer" || (!!toAccountId && toAccountId !== accountId));
  const Close = icons.close;

  if (accounts.length === 0) {
    return (
      <main className="space-y-4">
        <Header title={TITLES[kind]} Close={Close} />
        <Card>
          <p className="type-body text-muted-foreground">Ainda não tens contas. Cria uma conta antes de registar movimentos.</p>
        </Card>
      </main>
    );
  }

  return (
    <main>
      <form action={action} className="flex flex-col gap-3.5">
        <Header title={TITLES[kind]} Close={Close} />

        <input type="hidden" name="kind" value={kind} />
        <input type="hidden" name="amount" value={amount} />
        <input type="hidden" name="category_id" value={kind === "transfer" ? "" : categoryId} />
        <input type="hidden" name="entity_id" value={kind === "transfer" ? "" : entityId} />

        <Tabs value={kind} onValueChange={(v) => chooseKind(v as Kind)}>
          <TabsList aria-label="Tipo de movimento">
            <TabsTrigger value="expense">Despesa</TabsTrigger>
            <TabsTrigger value="income">Receita</TabsTrigger>
            <TabsTrigger value="transfer" disabled={accounts.length < 2}>Transferir</TabsTrigger>
          </TabsList>
        </Tabs>

        <Amount value={amount} className="py-1.5" />

        {kind !== "transfer" && shownCategories.length > 0 && (
          // Uma só linha com deslocamento horizontal, para o botão Guardar caber no ecrã (375×812).
          <ToggleGroup
            type="single"
            value={categoryId}
            onValueChange={chooseCategory}
            aria-label="Categoria"
            className="-mx-5 flex-nowrap overflow-x-auto px-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {shownCategories.map((c) => (
              <ToggleGroupItem key={c.id} value={c.id}>
                {c.name}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        )}

        <Card className="gap-0 py-1">
          <FieldRow label={kind === "transfer" ? "De" : "Conta"}>
            <select
              name="account_id"
              aria-label={kind === "transfer" ? "Conta de origem" : "Conta"}
              value={accountId}
              onChange={(e) => setAccountId(e.target.value)}
              className={nativeField}
            >
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>{accountLabel(a)}</option>
              ))}
            </select>
          </FieldRow>

          {kind === "transfer" && (
            <FieldRow label="Para">
              <select
                name="to_account_id"
                aria-label="Conta de destino"
                value={toAccountId}
                onChange={(e) => setToAccountId(e.target.value)}
                className={nativeField}
              >
                {accounts.map((a) => (
                  <option key={a.id} value={a.id} disabled={a.id === accountId}>{accountLabel(a)}</option>
                ))}
              </select>
            </FieldRow>
          )}

          <FieldRow label="Data">
            <input
              type="date"
              name="occurred_on"
              aria-label="Data"
              defaultValue={today}
              required
              className={nativeField}
            />
          </FieldRow>

          {kind !== "transfer" && entities.length > 0 && (
            <FieldRow label="Ligar a">
              <select
                aria-label="Ligar a"
                value={entityId}
                onChange={(e) => {
                  setEntityId(e.target.value);
                  setEntityTouched(true);
                }}
                className={nativeField}
              >
                <option value="">Nada</option>
                {entities.map((e) => (
                  <option key={e.id} value={e.id}>{e.name}</option>
                ))}
              </select>
            </FieldRow>
          )}

          <FieldRow label={kind === "transfer" ? "Nota" : "Descrição"}>
            <input
              name="merchant"
              aria-label={kind === "transfer" ? "Nota" : "Descrição"}
              placeholder={kind === "transfer" ? "Opcional" : kind === "income" ? "Ex.: Salário" : "Ex.: Continente"}
              maxLength={120}
              autoComplete="off"
              className={`${nativeField} placeholder:font-medium placeholder:text-muted-foreground`}
            />
          </FieldRow>
        </Card>

        <Keypad onKey={press} />

        {state?.error && (
          <p role="alert" className="type-body rounded-xl bg-coral-tint px-3 py-2 text-coral-ink">
            {state.error}
          </p>
        )}

        <Button type="submit" disabled={!valid || pending} className="w-full">
          {pending ? "A guardar…" : SUBMIT[kind]}
        </Button>
      </form>
    </main>
  );
}

function Header({ title, Close }: { title: string; Close: (typeof icons)["close"] }) {
  return (
    <header className="flex items-center justify-between">
      <h1 className="type-title-sm">{title}</h1>
      <Button asChild variant="ghost" size="icon" className="bg-card" aria-label="Fechar">
        <Link href="/financas/movimentos">
          <Close aria-hidden />
        </Link>
      </Button>
    </header>
  );
}
