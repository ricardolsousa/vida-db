export const NOTE_TITLE_MAX = 200;
export const NOTE_BODY_MAX = 20000;
export const TAGS_MAX = 10;
export const TAG_LEN = 30;

/** "Home, recipes , home" → ["home", "recipes"]; null when there are too many or one is too long. */
export function parseTags(text: string): string[] | null {
  const tags = [...new Set(text.split(",").map((t) => t.trim().replace(/\s+/g, " ").toLowerCase()).filter(Boolean))];
  return tags.length > TAGS_MAX || tags.some((t) => t.length > TAG_LEN) ? null : tags;
}

// Lower case without accents, so "cafe" finds "Café".
const fold = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** Whether every word of `query` appears in the note's title, text or tags. */
export function matchesSearch(note: { title: string; body: string; tags: string[] }, query: string) {
  const haystack = fold(`${note.title}\n${note.body}\n${note.tags.join(" ")}`);
  return fold(query).split(/\s+/).filter(Boolean).every((word) => haystack.includes(word));
}
