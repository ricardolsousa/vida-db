import { getTranslations } from "next-intl/server";

import { PageHeader } from "@/components/vida/page-header";
import { getHouseholdContext } from "@/lib/household";
import { THING_KINDS } from "@/lib/life";
import { createClient } from "@/lib/supabase/server";
import { AddTile, ThingTile } from "../thing-tile";

export const dynamic = "force-dynamic";

// Cars: every car of the household as a card, then "Add car".
export default async function Cars() {
  const [t, supabase] = await Promise.all([getTranslations("Life"), createClient()]);
  const [, cars] = await Promise.all([
    getHouseholdContext(supabase),
    supabase.from("entities").select("id, name, subtitle").eq("kind", "vehicle").is("archived_at", null).order("created_at"),
  ]);
  if (cars.error) throw new Error("Could not load the cars.");
  const { icon, tone } = THING_KINDS.vehicle;

  return (
    <main className="space-y-4">
      <PageHeader backHref="/life" title={t("sections.cars")} />
      {cars.data.length === 0 && <p className="type-body text-muted-foreground">{t("noCars")}</p>}
      <div className="grid grid-cols-2 gap-2">
        {cars.data.map((c) => (
          <ThingTile key={c.id} href={`/life/cars/${c.id}`} icon={icon} tone={tone} title={c.name} subtitle={c.subtitle} />
        ))}
        <AddTile href="/life/cars/new" label={t("addCar")} />
      </div>
    </main>
  );
}
