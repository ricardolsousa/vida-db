import { getTranslations } from "next-intl/server";

import { PageHeader } from "@/components/vida/page-header";
import { todayIn } from "@/lib/format";
import { getHouseholdContext } from "@/lib/household";
import { petAttributes, THING_KINDS } from "@/lib/life";
import { createClient } from "@/lib/supabase/server";
import { AddTile, ThingTile } from "../thing-tile";
import { petLine } from "./pet-line";

export const dynamic = "force-dynamic";

// Animals: every animal of the household as a card ("Cat · 4 years"), then "Add animal".
export default async function Pets() {
  const [t, supabase] = await Promise.all([getTranslations("Life"), createClient()]);
  const [{ timezone }, pets] = await Promise.all([
    getHouseholdContext(supabase),
    supabase.from("entities").select("id, name, attributes").eq("kind", "pet").is("archived_at", null).order("created_at"),
  ]);
  if (pets.error) throw new Error("Could not load the animals.");
  const today = todayIn(timezone);
  const { icon, tone } = THING_KINDS.pet;

  return (
    <main className="space-y-4">
      <PageHeader backHref="/life" title={t("sections.pets")} />
      {pets.data.length === 0 && <p className="type-body text-muted-foreground">{t("noPets")}</p>}
      <div className="grid grid-cols-2 gap-2">
        {pets.data.map((p) => (
          <ThingTile
            key={p.id}
            href={`/life/pets/${p.id}`}
            icon={icon}
            tone={tone}
            title={p.name}
            subtitle={petLine(petAttributes(p.attributes), today, t)}
          />
        ))}
        <AddTile href="/life/pets/new" label={t("addPet")} />
      </div>
    </main>
  );
}
