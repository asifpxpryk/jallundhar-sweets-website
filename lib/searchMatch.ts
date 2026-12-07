/**
 * Product search: apostrophes are dropped (so "hersheys" finds "Hershey's"), case and punctuation are
 * ignored, and every typed word must appear somewhere in the name, in any order ("almond hershey").
 */
export function searchText(value: string): string {
  return value
    .toLowerCase()
    .replace(/&amp;/g, "&")
    .replace(/['’‘`]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function searchWords(query: string): string[] {
  return searchText(query).split(" ").filter(Boolean);
}

/** True when every word of the query is found in the text. An empty query matches everything. */
export function matchesSearch(text: string, words: string[]): boolean {
  if (!words.length) return true;
  const hay = searchText(text);
  return words.every((word) => hay.includes(word));
}

/** Lower is better: the whole query as typed first, then names starting with the first word, then the rest. */
export function searchRank(text: string, words: string[]): number {
  const hay = searchText(text);
  const phrase = words.join(" ");
  if (hay.startsWith(phrase)) return 0;
  if (hay.includes(phrase)) return 1;
  if (words[0] && hay.startsWith(words[0])) return 2;
  return 3;
}
