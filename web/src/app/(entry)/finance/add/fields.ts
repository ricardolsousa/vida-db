import { isValidIsoDate, parseAmount } from "@/lib/format";

// Validation shared by the add and edit Server Actions. Not a "use server" module:
// these helpers run inside the actions, never from the browser.

export type TransactionFormState = { error?: string } | null;

export type Kind = "expense" | "income" | "transfer";

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function field(fd: FormData, k: string) {
  return String(fd.get(k) ?? "").trim();
}

export function optionalId(fd: FormData, k: string) {
  const v = field(fd, k);
  return UUID.test(v) ? v : null;
}

type ErrorKey = "invalidKind" | "amount" | "date" | "account";

// Fields common to every kind. The amount is always positive here; callers apply the sign.
export function parseCommonFields(
  fd: FormData,
): { ok: true; kind: Kind; amount: number; occurredOn: string; accountId: string } | { ok: false; error: ErrorKey } {
  const kind = field(fd, "kind");
  if (kind !== "expense" && kind !== "income" && kind !== "transfer") return { ok: false, error: "invalidKind" };

  const amount = parseAmount(field(fd, "amount"));
  if (amount === null) return { ok: false, error: "amount" };

  const occurredOn = field(fd, "occurred_on");
  if (!isValidIsoDate(occurredOn)) return { ok: false, error: "date" };

  const accountId = optionalId(fd, "account_id");
  if (!accountId) return { ok: false, error: "account" };

  return { ok: true, kind, amount, occurredOn, accountId };
}

// Expense/income columns written by insert and update (sign applied from the kind).
export function expenseIncomeRow(fd: FormData, kind: "expense" | "income", amount: number, occurredOn: string, accountId: string) {
  return {
    account_id: accountId,
    kind,
    amount: kind === "expense" ? -amount : amount,
    occurred_on: occurredOn,
    category_id: optionalId(fd, "category_id"),
    entity_id: optionalId(fd, "entity_id"),
    merchant: field(fd, "merchant").slice(0, 120) || null,
  };
}
