"use client";

import { useTranslations } from "next-intl";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";

import { LinkIcon, Spinner } from "@/components/vida/pending";

const DEBOUNCE_MS = 250;

// The search field: as you type (after a short pause) it puts the text in the address
// (?q=…), so the page searches on the server and going back keeps the results.
export function SearchBox({ initial }: { initial: string }) {
  const t = useTranslations("Search");
  const router = useRouter();
  const path = usePathname();
  const [value, setValue] = useState(initial);
  const [pending, startTransition] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  const go = (q: string) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(
      () => startTransition(() => router.replace(q.trim() ? `${path}?q=${encodeURIComponent(q.trim())}` : path, { scroll: false })),
      DEBOUNCE_MS,
    );
  };

  return (
    <form role="search" onSubmit={(e) => e.preventDefault()} className="relative">
      <span aria-hidden className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-muted-foreground">
        {pending ? <Spinner /> : <LinkIcon icon="search" />}
      </span>
      <input
        ref={input}
        type="search"
        name="q"
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          go(e.target.value);
        }}
        aria-label={t("title")}
        placeholder={t("placeholder")}
        autoFocus={!initial}
        autoComplete="off"
        enterKeyHint="search"
        className="type-body h-12 w-full rounded-2xl border border-border bg-card pr-11 pl-11 outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button
          type="button"
          aria-label={t("clear")}
          onClick={() => {
            setValue("");
            go("");
            input.current?.focus();
          }}
          className="absolute inset-y-0 right-1 flex min-w-tap-target items-center justify-center text-muted-foreground"
        >
          <LinkIcon icon="close" />
        </button>
      )}
      <span className="sr-only" aria-live="polite">
        {pending ? t("searching") : ""}
      </span>
    </form>
  );
}
