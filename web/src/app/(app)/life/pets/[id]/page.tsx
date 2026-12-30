import { notFound, redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";

import type { Locale } from "@/i18n/locales";
import { UUID } from "@/lib/form";
import { dayMonth, todayIn } from "@/lib/format";
import { getHouseholdContext } from "@/lib/household";
import { PETS_ENABLED, petAttributes } from "@/lib/life";
import { createClient } from "@/lib/supabase/server";
import { ThingPage } from "../../thing-page";
import { petAge, petLine } from "../pet-line";

export const dynamic = "force-dynamic";

// An animal: species, breed, birth date, age and microchip, then its reminders and expenses.
export default async function PetPage({ params }: { params: Promise<{ id: string }> }) {
  if (!PETS_ENABLED) redirect("/life/pets"); // animals are paused (see lib/life.ts)
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const [t, locale, supabase] = await Promise.all([getTranslations("Life"), getLocale(), createClient()]);
  // RLS: an animal from another household simply isn't returned.
  const [{ timezone }, pet] = await Promise.all([
    getHouseholdContext(supabase),
    supabase.from("entities").select("id, name, attributes").eq("id", id).eq("kind", "pet").is("archived_at", null).maybeSingle(),
  ]);
  if (pet.error) throw new Error("Could not load the animal.");
  if (!pet.data) notFound();
  const today = todayIn(timezone);
  const a = petAttributes(pet.data.attributes);
  return (
    <ThingPage
      supabase={supabase}
      kind="pet"
      id={id}
      name={pet.data.name}
      subtitle={petLine(a, today, t)}
      today={today}
      details={[
        [t("pet.species"), a.species ? t(`species.${a.species}`) : undefined],
        [t("pet.breed"), a.breed],
        [t("pet.birthDate"), a.birth_date ? `${dayMonth(a.birth_date, locale as Locale)} ${a.birth_date.slice(0, 4)}` : undefined],
        [t("pet.age"), petAge(a, today, t)],
        [t("pet.chip"), a.chip],
      ]}
    />
  );
}
