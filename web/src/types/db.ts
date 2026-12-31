// Short names for database types. Always derived from the generated `lib/database.types.ts`
// (never edited by hand, regenerated with `supabase gen types`), so a schema change shows up
// here as a type error instead of a silent mismatch.
import { Constants, type Enums, type Tables } from "@/lib/database.types";

// ---------- rows ----------
export type Account = Tables<"accounts">;
export type Category = Tables<"categories">;
export type Entity = Tables<"entities">;
export type Transaction = Tables<"transactions">;

// ---------- enums ----------
export type AccountType = Enums<"account_type">;
export type TxnKind = Enums<"txn_kind">;
export type Priority = Enums<"priority">;
export type Frequency = Enums<"frequency">;
export type ReminderCategory = Enums<"reminder_category">;
export type RecurringKind = Enums<"recurring_kind">;
/** Kinds the user can create or edit directly (transfers go through `create_transfer`). */
export type ExpenseIncomeKind = Exclude<TxnKind, "transfer">;

// ---------- enum values, for selects and validation ----------
export const ACCOUNT_TYPES = Constants.public.Enums.account_type;
const TXN_KINDS = Constants.public.Enums.txn_kind;
export const PRIORITIES = Constants.public.Enums.priority;
export const FREQUENCIES = Constants.public.Enums.frequency;
export const REMINDER_CATEGORIES = Constants.public.Enums.reminder_category;
export const RECURRING_KINDS = Constants.public.Enums.recurring_kind;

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

export function isReminderCategory(value: string): value is ReminderCategory {
  return (REMINDER_CATEGORIES as readonly string[]).includes(value);
}

export function isRecurringKind(value: string): value is RecurringKind {
  return (RECURRING_KINDS as readonly string[]).includes(value);
}
