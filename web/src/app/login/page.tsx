"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LocaleSwitcher } from "@/components/vida/locale-switcher";
import { FormError } from "@/components/vida/form-error";
import { Spinner } from "@/components/vida/pending";
import { useFormAction } from "@/lib/use-form-action";
import { signIn, signUp } from "./actions";

export default function LoginPage() {
  const t = useTranslations("Login");
  const [mode, setMode] = useState<"in" | "up">("in");
  // Submitting through onSubmit keeps the email (and name) when the server returns an error.
  const [inState, inSubmit, inPending] = useFormAction(signIn);
  const [upState, upSubmit, upPending] = useFormAction(signUp);
  const state = (mode === "in" ? inState : upState) as { error?: string; info?: string } | null;
  const pending = inPending || upPending;

  return (
    <main className="relative mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6">
      <LocaleSwitcher className="absolute right-6 top-safe" />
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

      <form onSubmit={mode === "in" ? inSubmit : upSubmit} className="space-y-3">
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
        <FormError message={state?.error} />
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
