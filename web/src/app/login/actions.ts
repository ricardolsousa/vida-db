"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";

import { rememberLocale } from "@/i18n/actions";
import { toLocale } from "@/i18n/locales";
import { createClient } from "@/lib/supabase/server";

function field(fd: FormData, k: string) {
  return String(fd.get(k) ?? "").trim();
}

export async function signIn(_: unknown, fd: FormData) {
  const t = await getTranslations("Login");
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email: field(fd, "email"), password: field(fd, "password") });
  if (error) return { error: t("invalidCredentials") };

  // Use the language saved in the profile from now on.
  const { data: profile } = await supabase.from("profiles").select("locale").eq("id", data.user.id).single();
  const saved = toLocale(profile?.locale);
  if (saved) await rememberLocale(saved);
  redirect("/");
}

export async function signUp(_: unknown, fd: FormData) {
  const t = await getTranslations("Login");
  const password = field(fd, "password");
  if (password.length < 8) return { error: t("passwordTooShort") };

  const origin = (await headers()).get("origin") ?? "";
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: field(fd, "email"),
    password,
    // locale: the language the person signed up in (stored in profiles.locale by the sign-up trigger).
    options: { data: { name: field(fd, "name"), locale: await getLocale() }, emailRedirectTo: `${origin}/auth/callback` },
  });
  if (error) return { error: t("signUpFailed") };
  if (!data.session) return { info: t("checkEmail") };
  redirect("/");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
