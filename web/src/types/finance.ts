// Finance shapes shared by more than one screen.
import type { Account, Category, Entity } from "./db";

// Options offered by the transaction form (loaded by `loadFormOptions`).
export type AccountOption = Pick<Account, "id" | "name" | "type" | "last4">;
export type CategoryOption = Pick<Category, "id" | "name" | "kind" | "entity_kind">;
export type EntityOption = Pick<Entity, "id" | "name" | "kind">;
