import { getTranslations } from "next-intl/server";

export default async function Life() {
  const [nav, common] = await Promise.all([getTranslations("Nav"), getTranslations("Common")]);
  return (
    <main>
      <h1 className="type-title">{nav("life")}</h1>
      <p className="type-body mt-2 text-muted-foreground">{common("comingSoon")}</p>
    </main>
  );
}
