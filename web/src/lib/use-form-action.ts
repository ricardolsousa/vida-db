"use client";

import { useActionState, useTransition } from "react";

// Like useActionState, but the form keeps what the person typed when the action returns an error.
// (With <form action={…}>, React 19 resets the form after every submit, errors included.)
// Use as <form onSubmit={onSubmit}>. `S` is what the action returns (usually ActionState).
export function useFormAction<S>(action: (state: S | null, fd: FormData) => Promise<S | null>) {
  const [state, dispatch, pending] = useActionState<S | null, FormData>(action, null);
  const [, startTransition] = useTransition();
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => dispatch(fd));
  };
  return [state, onSubmit, pending] as const;
}
