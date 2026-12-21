import type { createClient } from "@/lib/supabase/server";
import { UUID } from "./fields";

type Client = Awaited<ReturnType<typeof createClient>>;

// Accounts, top-level categories and entities offered by the transaction form.
// `keep` adds rows the transaction being edited already uses, even if they were archived since
// (or are a subcategory), so editing never silently changes them.
export async function loadFormOptions(
  supabase: Client,
  keep: { accountId?: string | null; categoryId?: string | null; entityId?: string | null } = {},
) {
  const extra = (id: string | null | undefined, active: string) =>
    id && UUID.test(id) ? `${active},id.eq.${id}` : null;

  let accounts = supabase.from("accounts").select("id, name, type, last4");
  const keepAccount = extra(keep.accountId, "archived_at.is.null");
  accounts = keepAccount ? accounts.or(keepAccount) : accounts.is("archived_at", null);

  let categories = supabase.from("categories").select("id, name, kind, entity_kind");
  const keepCategory = extra(keep.categoryId, "and(archived_at.is.null,parent_id.is.null)");
  categories = keepCategory ? categories.or(keepCategory) : categories.is("archived_at", null).is("parent_id", null);

  let entities = supabase.from("entities").select("id, name, kind");
  const keepEntity = extra(keep.entityId, "archived_at.is.null");
  entities = keepEntity ? entities.or(keepEntity) : entities.is("archived_at", null);

  const [a, c, e] = await Promise.all([
    accounts.order("sort_order").order("name"),
    categories.order("sort_order").order("name"),
    entities.order("name"),
  ]);

  return { accounts: a.data ?? [], categories: c.data ?? [], entities: e.data ?? [] };
}
