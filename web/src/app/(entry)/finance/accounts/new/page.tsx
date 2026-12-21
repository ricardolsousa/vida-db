import { getHouseholdContext } from "@/lib/household";
import { createClient } from "@/lib/supabase/server";
import { AccountForm } from "../account-form";

export const dynamic = "force-dynamic";

export default async function NewAccount() {
  await getHouseholdContext(await createClient()); // signed in, with an active household
  return <AccountForm />;
}
