export type Piece = { text: string; mark?: "em" | "strong" };

// The opening marker must touch a word; the current headings keep a space before the closing one.
const MARKED = /\*\*(?!\s)([^*\n]+?)\*\*|\*(?!\s)([^*\n]+?)\*/g;

export function parseInline(value: string): Piece[] {
  const pieces: Piece[] = [];
  let end = 0;
  for (const match of value.matchAll(MARKED)) {
    if (match.index > end) pieces.push({ text: value.slice(end, match.index) });
    pieces.push(match[1] ? { text: match[1], mark: "strong" } : { text: match[2], mark: "em" });
    end = match.index + match[0].length;
  }
  if (end < value.length) pieces.push({ text: value.slice(end) });
  return pieces;
}

export function paragraphs(value: string): string[] {
  return value.split(/\r?\n\s*\n/).map((part) => part.trim()).filter(Boolean);
}
