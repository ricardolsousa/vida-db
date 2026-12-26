// Result of a Server Action used with useActionState: null until the first submit, then an
// error message (already translated) if it failed. On success the action usually redirects;
// actions that stay on the page (inline add forms) return { ok: true } instead.
export type ActionState = { error?: string; ok?: boolean } | null;
