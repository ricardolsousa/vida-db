import { getTranslations } from "next-intl/server";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FieldRow } from "@/components/vida/field-row";
import { LocaleSwitcher } from "@/components/vida/locale-switcher";
import { PageHeader } from "@/components/vida/page-header";
import { getHouseholdContext } from "@/lib/household";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "../../login/actions";

export const dynamic = "force-dynamic";

// Account (opened from the icon at the top of Today): email and name of the signed-in user, language and sign out.
export default async function Account() {
  const [t, nav, common, supabase] = await Promise.all([
    getTranslations("Account"),
    getTranslations("Nav"),
    getTranslations("Common"),
    createClient(),
  ]);
  // Email comes from the Auth user (getUser, rule 4); the name from the profile.
  const [{ data: { user } }, context] = await Promise.all([supabase.auth.getUser(), getHouseholdContext(supabase)]);

  return (
    <main className="space-y-4">
      <PageHeader backHref="/" title={nav("account")} />

      <Card className="gap-0 py-1">
        <FieldRow label={t("email")}>
          <span className="block max-w-[14rem] truncate">{user?.email}</span>
        </FieldRow>
        <FieldRow label={t("name")}>
          <span className="block max-w-[14rem] truncate">{context.displayName ?? "—"}</span>
        </FieldRow>
        <FieldRow label={common("language")}>
          <LocaleSwitcher />
        </FieldRow>
      </Card>

      <form action={signOut}>
        <Button variant="secondary" className="w-full">{t("signOut")}</Button>
      </form>
    </main>
  );
}
