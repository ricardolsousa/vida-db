"use client";

import { useTranslations } from "next-intl";
import { useActionState, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LocaleSwitcher } from "@/components/vida/locale-switcher";
import { Spinner } from "@/components/vida/pending";
import { signIn, signUp } from "./actions";

export default function LoginPage() {
  const t = useTranslations("Login");
  const [mode, setMode] = useState<"in" | "up">("in");
  const [inState, inAction, inPending] = useActionState(signIn, null);
  const [upState, upAction, upPending] = useActionState(signUp, null);
  const state = (mode === "in" ? inState : upState) as { error?: string; info?: string } | null;
  const pending = inPending || upPending;

  return (
    <main className="relative mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6">
      <LocaleSwitcher className="absolute right-6 top-[max(1.5rem,env(safe-area-inset-top))]" />
      <div className="mb-10">
        <div className="type-title mb-4 grid size-12 place-items-center rounded-xl bg-primary text-primary-foreground">V</div>
        <h1 className="type-title">Vida</h1>
        <p className="type-body text-muted-foreground">{t("tagline")}</p>
      </div>

      <Tabs value={mode} onValueChange={(v) => setMode(v as "in" | "up")} className="mb-5">
        <TabsList>
          <TabsTrigger value="in">{t("signIn")}</TabsTrigger>
          <TabsTrigger value="up">{t("signUp")}</TabsTrigger>
        </TabsList>
      </Tabs>

      <form action={mode === "in" ? inAction : upAction} className="space-y-3">
        {mode === "up" && (
          <div className="space-y-1.5">
            <Label htmlFor="name">{t("name")}</Label>
            <Input id="name" name="name" autoComplete="name" />
          </div>
        )}
        <div className="space-y-1.5">
          <Label htmlFor="email">{t("email")}</Label>
          <Input id="email" name="email" type="email" required autoComplete="email" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="password">{t("password")}</Label>
          <Input
            id="password"
            name="password"
            type="password"
            required
            minLength={8}
            autoComplete={mode === "in" ? "current-password" : "new-password"}
          />
        </div>
        {state?.error && (
          <p role="alert" className="type-body rounded-xl bg-coral-tint px-3 py-2 text-coral-ink">
            {state.error}
          </p>
        )}
        {state?.info && (
          <p role="status" className="type-body rounded-xl bg-brand-tint px-3 py-2 text-brand">
            {state.info}
          </p>
        )}
        <Button disabled={pending} className="mt-2 w-full">
          {pending && <Spinner />}
          {pending ? t("processing") : mode === "in" ? t("signIn") : t("signUp")}
        </Button>
      </form>
    </main>
  );
}
