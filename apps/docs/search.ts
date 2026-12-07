// Search excerpts: the sentence of a guide that contains the searched words, split so the words can be set in bold.

export type ExcerptPart = { text: string; match: boolean };

const maxLength = 220;

function plainText(markdown: string) {
  return markdown
    .replace(/^`{3}[^\n]*\n[\s\S]*?^`{3}\s*$/gm, "")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/^\s*\|?\s*:?-{3,}.*$/gm, "")
    .replace(/\|/g, " ")
    .replace(/^#+\s*/gm, "")
    .replace(/^\s*(?:[-*]|\d+\.)\s+/gm, "")
    .replace(/\*\*|`/g, "");
}

function fold(value: string) {
  return value.toLocaleLowerCase("en").normalize("NFD").replace(/\p{M}/gu, "");
}

function escape(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Finds the first sentence holding every term (or else the first term), shortened around it, with the terms marked. */
export function guideExcerpt(markdown: string, terms: readonly string[]): ExcerptPart[] {
  const words = terms.filter(Boolean);
  if (!words.length) return [];
  const sentences = plainText(markdown)
    .split(/\n+/)
    // A sentence ends at a stop followed by a space, so `.ck-btn.ck-btn--primary` stays whole.
    .flatMap((line) => line.split(/(?<=[.!?])\s+/))
    .map((sentence) => sentence.replace(/\s+/g, " ").trim())
    .filter(Boolean);
  const sentence =
    sentences.find((text) => words.every((word) => fold(text).includes(word))) ??
    sentences.find((text) => fold(text).includes(words[0]));
  if (!sentence) return [];

  let text = sentence;
  if (text.length > maxLength) {
    const at = fold(text).indexOf(words[0]);
    const start = Math.max(0, Math.min(at - maxLength / 3, text.length - maxLength));
    const cut = text.slice(start, start + maxLength);
    const from = start > 0 ? cut.indexOf(" ") + 1 : 0;
    const to = start + maxLength < text.length ? cut.lastIndexOf(" ") : cut.length;
    text = (start > 0 ? "…" : "") + cut.slice(from, to) + (to < cut.length ? "…" : "");
  }

  // Folding keeps one character per letter for English text, so positions found in the folded text hold in the original.
  const pattern = new RegExp(words.map(escape).join("|"), "g");
  const folded = fold(text);
  if (folded.length !== text.length) return [{ text, match: false }];
  const parts: ExcerptPart[] = [];
  let last = 0;
  for (const found of folded.matchAll(pattern)) {
    const index = found.index ?? 0;
    if (index > last) parts.push({ text: text.slice(last, index), match: false });
    parts.push({ text: text.slice(index, index + found[0].length), match: true });
    last = index + found[0].length;
  }
  if (last < text.length) parts.push({ text: text.slice(last), match: false });
  return parts;
}
