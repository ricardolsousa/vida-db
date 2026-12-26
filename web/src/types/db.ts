// Short names for database types. Always derived from the generated `lib/database.types.ts`
// (never edited by hand, regenerated with `supabase gen types`), so a schema change shows up
// here as a type error instead of a silent mismatch.
import { Constants, type Enums, type Tables } from "@/lib/database.types";

// ---------- rows ----------
export type Account = Tables<"accounts">;
export type Category = Tables<"categories">;
export type Entity = Tables<"entities">;
export type Transaction = Tables<"transactions">;
export type Profile = Tables<"profiles">;
export type AccountBalance = Tables<"v_account_balances">;
export type Task = Tables<"tasks">;
export type TaskList = Tables<"task_lists">;

// ---------- enums ----------
export type AccountType = Enums<"account_type">;
export type CategoryKind = Enums<"category_kind">;
export type EntityKind = Enums<"entity_kind">;
export type TxnKind = Enums<"txn_kind">;
export type Priority = Enums<"priority">;
export type Frequency = Enums<"frequency">;
/** Kinds the user can create or edit directly (transfers go through `create_transfer`). */
export type ExpenseIncomeKind = Exclude<TxnKind, "transfer">;

// ---------- enum values, for selects and validation ----------
export const ACCOUNT_TYPES = Constants.public.Enums.account_type;
export const TXN_KINDS = Constants.public.Enums.txn_kind;
export const PRIORITIES = Constants.public.Enums.priority;
export const FREQUENCIES = Constants.public.Enums.frequency;

export function isAccountType(value: string): value is AccountType {
  return (ACCOUNT_TYPES as readonly string[]).includes(value);
}

export function isTxnKind(value: string): value is TxnKind {
  return (TXN_KINDS as readonly string[]).includes(value);
}

export function isPriority(value: string): value is Priority {
  return (PRIORITIES as readonly string[]).includes(value);
}

export function isFrequency(value: string): value is Frequency {
  return (FREQUENCIES as readonly string[]).includes(value);
}
