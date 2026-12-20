"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

function field(fd: FormData, k: string) {
  return String(fd.get(k) ?? "").trim();
}

export async function signIn(_: unknown, fd: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email: field(fd, "email"), password: field(fd, "password") });
  if (error) return { error: "Email ou palavra-passe incorretos." };
  redirect("/");
}

export async function signUp(_: unknown, fd: FormData) {
  const password = field(fd, "password");
  if (password.length < 8) return { error: "A palavra-passe precisa de pelo menos 8 caracteres." };

  const origin = (await headers()).get("origin") ?? "";
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: field(fd, "email"),
    password,
    options: { data: { name: field(fd, "name") }, emailRedirectTo: `${origin}/auth/callback` },
  });
  if (error) return { error: "Não foi possível criar a conta. Já existe uma com este email?" };
  if (!data.session) return { info: "Enviámos-te um email para confirmares a conta." };
  redirect("/");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
