import type { getTranslations } from "next-intl/server";

import { age, type PetAttributes } from "@/lib/life";

type T = Awaited<ReturnType<typeof getTranslations<"Life">>>;

/** "Cat · 4 years": species and age, worked out on the day (not stored, since age changes). */
export function petLine(a: PetAttributes, today: string, t: T) {
  const howOld = age(a.birth_date, today);
  const ageText = howOld === null ? null : "years" in howOld ? t("pet.years", { count: howOld.years }) : t("pet.months", { count: howOld.months });
  return [a.species ? t(`species.${a.species}`) : a.breed, ageText].filter(Boolean).join(" · ") || null;
}

/** The age alone, for the details list. */
export function petAge(a: PetAttributes, today: string, t: T) {
  const howOld = age(a.birth_date, today);
  return howOld === null ? undefined : "years" in howOld ? t("pet.years", { count: howOld.years }) : t("pet.months", { count: howOld.months });
}
