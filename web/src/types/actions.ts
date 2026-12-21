// Result of a Server Action used with useActionState: null until the first submit, then an
// error message (already translated) if it failed. On success the action redirects instead.
export type ActionState = { error?: string } | null;
