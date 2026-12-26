// Small helpers for Server Actions that read a FormData. Not a "use server" module.

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** A form field as trimmed text ("" when missing). */
export function field(fd: FormData, k: string) {
  return String(fd.get(k) ?? "").trim();
}
