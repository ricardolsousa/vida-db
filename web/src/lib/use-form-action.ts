"use client";

import { useActionState, useTransition } from "react";

import type { ActionState } from "@/types/actions";

// Like useActionState, but the form keeps what the person typed when the action returns an error.
// (With <form action={…}>, React 19 resets the form after every submit, errors included.)
// Use as <form onSubmit={onSubmit}>.
export function useFormAction(action: (state: ActionState, fd: FormData) => Promise<ActionState>) {
  const [state, dispatch, pending] = useActionState(action, null);
  const [, startTransition] = useTransition();
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => dispatch(fd));
  };
  return [state, onSubmit, pending] as const;
}
