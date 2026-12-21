"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useActionState, useEffect, useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { FieldRow } from "@/components/vida/field-row";
import { icons } from "@/components/vida/icons";
import { Amount, applyKey, Keypad, type KeypadKey } from "@/components/vida/keypad";
import type { Database } from "@/lib/database.types";
import { parseAmount } from "@/lib/format";
import type { Kind, TransactionFormState } from "./fields";
type EntityKind = Database["public"]["Enums"]["entity_kind"];

type Account = { id: string; name: string; type: Database["public"]["Enums"]["account_type"]; last4: string | null };
type Category = { id: string; name: string; kind: Database["public"]["Enums"]["category_kind"]; entity_kind: EntityKind | null };
type Entity = { id: string; name: string; kind: EntityKind };

const TITLE = { expense: "titleExpense", income: "titleIncome", transfer: "titleTransfer" } as const;
const SUBMIT = { expense: "submitExpense", income: "submitIncome", transfer: "submitTransfer" } as const;
const EDIT_TITLE = { expense: "titleExpense", income: "titleIncome", transfer: "titleTransfer" } as const;

const accountLabel = (a: Account) => (a.last4 ? `${a.name} •• ${a.last4}` : a.name);

// Native field (select/date) aligned right inside a FieldRow.
const nativeField =
  "min-h-tap-target max-w-[13rem] truncate rounded-sm bg-transparent text-right outline-none focus-visible:ring-2 focus-visible:ring-ring";

// Values of the transaction being edited (expense or income only; transfers are read-only).
export type EditableTransaction = {
  id: string;
  kind: "expense" | "income";
  amount: string; // positive, keypad format ("12.5")
  accountId: string;
  categoryId: string | null;
  entityId: string | null;
  occurredOn: string;
  merchant: string | null;
};

type Props = {
  accounts: Account[];
  categories: Category[];
  entities: Entity[];
  action: (state: TransactionFormState, fd: FormData) => Promise<TransactionFormState>;
  closeHref?: string;
  // Rendered after the form, inside <main> (e.g. the delete button on the edit screen).
  footer?: ReactNode;
  // Extra hidden fields sent with the form (e.g. the list filters to return to).
  hidden?: Record<string, string>;
} & ({ mode: "add"; initialKind: Kind; today: string } | { mode: "edit"; transaction: EditableTransaction });

// Add (`mode="add"`) and edit (`mode="edit"`) a transaction. The amount is always positive here;
// the Server Action applies the sign from the kind.
export function TransactionForm(props: Props) {
  const { accounts, categories, entities, closeHref = "/finance/transactions", footer, hidden } = props;
  const editing = props.mode === "edit" ? props.transaction : null;
  const t = useTranslations("AddTransaction");
  const te = useTranslations("EditTransaction");
  const ta = useTranslations("Accounts");
  const [state, action, pending] = useActionState(props.action, null);
  const [kind, setKind] = useState<Kind>(editing ? editing.kind : props.mode === "add" ? props.initialKind : "expense");
  const [amount, setAmount] = useState(editing?.amount ?? "");
  const [categoryId, setCategoryId] = useState(editing?.categoryId ?? "");
  const [entityId, setEntityId] = useState(editing?.entityId ?? "");
  // An existing link counts as the user's choice: changing the category doesn't replace it.
  const [entityTouched, setEntityTouched] = useState(!!editing?.entityId);
  const [accountId, setAccountId] = useState(editing?.accountId ?? accounts[0]?.id ?? "");
  const [toAccountId, setToAccountId] = useState(accounts[1]?.id ?? "");

  const press = (k: KeypadKey) => setAmount((v) => applyKey(v, k));

  // Physical keyboard (desktop): digits, comma/dot and backspace.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (e.metaKey || e.ctrlKey || e.altKey || target?.closest("input, select, textarea")) return;
      if (/^\d$/.test(e.key)) press(e.key as KeypadKey);
      else if (e.key === "," || e.key === ".") press("decimal");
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
    setCategoryId(""); // expense and income categories are different
  }

  // The category suggests the entity (Car → the only vehicle), unless the user already chose one.
  function chooseCategory(id: string) {
    setCategoryId(id);
    if (entityTouched) return;
    const ek = categories.find((c) => c.id === id)?.entity_kind;
    const matches = ek ? entities.filter((e) => e.kind === ek) : [];
    setEntityId(matches.length === 1 ? matches[0].id : "");
  }

  const valid = parseAmount(amount) !== null && !!accountId && (kind !== "transfer" || (!!toAccountId && toAccountId !== accountId));
  const title = editing ? te(EDIT_TITLE[kind]) : t(TITLE[kind]);

  if (accounts.length === 0) {
    return (
      <main className="space-y-4">
        <EntryHeader title={title} href={closeHref} />
        <Card>
          <p className="type-body text-muted-foreground">{t("noAccounts")}</p>
        </Card>
        <Button asChild className="w-full">
          <Link href="/finance/accounts/new">{ta("add")}</Link>
        </Button>
      </main>
    );
  }

  return (
    <main>
      <form action={action} className="flex flex-col gap-3.5">
        <EntryHeader title={title} href={closeHref} />

        {editing && <input type="hidden" name="id" value={editing.id} />}
        {Object.entries(hidden ?? {}).map(([name, value]) => (
          <input key={name} type="hidden" name={name} value={value} />
        ))}
        <input type="hidden" name="kind" value={kind} />
        <input type="hidden" name="amount" value={amount} />
        <input type="hidden" name="category_id" value={kind === "transfer" ? "" : categoryId} />
        <input type="hidden" name="entity_id" value={kind === "transfer" ? "" : entityId} />

        <Tabs value={kind} onValueChange={(v) => chooseKind(v as Kind)}>
          <TabsList aria-label={t("kind")}>
            <TabsTrigger value="expense">{t("expense")}</TabsTrigger>
            <TabsTrigger value="income">{t("income")}</TabsTrigger>
            {!editing && (
              <TabsTrigger value="transfer" disabled={accounts.length < 2}>{t("transfer")}</TabsTrigger>
            )}
          </TabsList>
        </Tabs>

        <Amount value={amount} className="py-1.5" />

        {kind !== "transfer" && shownCategories.length > 0 && (
          // A single scrolling row, so the Save button fits on screen (375×812).
          <ToggleGroup
            type="single"
            value={categoryId}
            onValueChange={chooseCategory}
            aria-label={t("category")}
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
          <FieldRow label={kind === "transfer" ? t("from") : t("account")}>
            <select
              name="account_id"
              aria-label={kind === "transfer" ? t("fromAccount") : t("account")}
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
            <FieldRow label={t("to")}>
              <select
                name="to_account_id"
                aria-label={t("toAccount")}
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

          <FieldRow label={t("date")}>
            <input type="date" name="occurred_on" aria-label={t("date")} defaultValue={editing ? editing.occurredOn : props.mode === "add" ? props.today : undefined} required className={nativeField} />
          </FieldRow>

          {kind !== "transfer" && entities.length > 0 && (
            <FieldRow label={t("linkTo")}>
              <select
                aria-label={t("linkTo")}
                value={entityId}
                onChange={(e) => {
                  setEntityId(e.target.value);
                  setEntityTouched(true);
                }}
                className={nativeField}
              >
                <option value="">{t("nothing")}</option>
                {entities.map((e) => (
                  <option key={e.id} value={e.id}>{e.name}</option>
                ))}
              </select>
            </FieldRow>
          )}

          <FieldRow label={kind === "transfer" ? t("note") : t("description")}>
            <input
              name="merchant"
              aria-label={kind === "transfer" ? t("note") : t("description")}
              placeholder={kind === "transfer" ? t("optional") : kind === "income" ? t("placeholderIncome") : t("placeholderExpense")}
              maxLength={120}
              autoComplete="off"
              defaultValue={editing?.merchant ?? undefined}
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
          {pending ? t("saving") : editing ? te("submit") : t(SUBMIT[kind])}
        </Button>
      </form>
      {footer}
    </main>
  );
}

// Screen title with the close button (back to `href`).
export function EntryHeader({ title, href }: { title: string; href: string }) {
  const t = useTranslations("Common");
  const Close = icons.close;
  return (
    <header className="flex items-center justify-between">
      <h1 className="type-title-sm">{title}</h1>
      <Button asChild variant="ghost" size="icon" className="bg-card" aria-label={t("close")}>
        <Link href={href}>
          <Close aria-hidden />
        </Link>
      </Button>
    </header>
  );
}
