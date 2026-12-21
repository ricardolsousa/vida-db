// Finance shapes shared by more than one screen.
import type { Account, Category, Entity, Transaction } from "./db";

// Options offered by the transaction form (loaded by `loadFormOptions`).
export type AccountOption = Pick<Account, "id" | "name" | "type" | "last4">;
export type CategoryOption = Pick<Category, "id" | "name" | "kind" | "entity_kind">;
export type EntityOption = Pick<Entity, "id" | "name" | "kind">;

// A transaction as listed (Transactions screen, Finance summary); see TRANSACTION_ROW_SELECT.
export type TransactionListRow = Pick<Transaction, "id" | "kind" | "amount" | "occurred_on" | "merchant" | "description"> & {
  categories: Pick<Category, "name" | "icon" | "tone"> | null;
  accounts: Pick<Account, "name"> | null;
  entities: Pick<Entity, "name"> | null;
};
