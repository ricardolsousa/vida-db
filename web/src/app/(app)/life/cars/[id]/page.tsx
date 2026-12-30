import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { UUID } from "@/lib/form";
import { todayIn } from "@/lib/format";
import { getHouseholdContext } from "@/lib/household";
import { carAttributes } from "@/lib/life";
import { createClient } from "@/lib/supabase/server";
import { ThingPage } from "../../thing-page";

export const dynamic = "force-dynamic";

// A car: plate, make and model, year and fuel, then its reminders and expenses (ThingPage).
export default async function CarPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const [t, supabase] = await Promise.all([getTranslations("Life"), createClient()]);
  // RLS: a car from another household simply isn't returned.
  const [{ timezone }, car] = await Promise.all([
    getHouseholdContext(supabase),
    supabase.from("entities").select("id, name, subtitle, attributes").eq("id", id).eq("kind", "vehicle").is("archived_at", null).maybeSingle(),
  ]);
  if (car.error) throw new Error("Could not load the car.");
  if (!car.data) notFound();
  const a = carAttributes(car.data.attributes);
  return (
    <ThingPage
      supabase={supabase}
      kind="vehicle"
      id={id}
      name={car.data.name}
      subtitle={car.data.subtitle}
      today={todayIn(timezone)}
      details={[
        [t("car.plate"), a.plate],
        [t("car.makeModel"), [a.make, a.model].filter(Boolean).join(" ") || undefined],
        [t("car.year"), a.year?.toString()],
        [t("car.fuel"), a.fuel ? t(`fuels.${a.fuel}`) : undefined],
      ]}
    />
  );
}
