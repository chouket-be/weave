// A link target is safe when it is relative (no scheme) or uses an allowed scheme;
// `javascript:`, `data:` and the like never reach the page.
const allowedSchemes = new Set(["http", "https", "mailto", "tel"]);

/**
 * The link target to render, or `undefined` when the target is not safe: a relative address or
 * fragment, or an `http:`, `https:`, `mailto:` or `tel:` URL. Anything else is refused.
 * Browsers strip leading control characters and spaces and remove tab/line-feed/carriage-return
 * anywhere in a URL before reading its scheme, so the scheme is read on the normalized target:
 * `"java\tscript:…"` is a `javascript:` URL and is refused.
 */
export function safeUrl(href: string): string | undefined {
  const normalized = href.replace(/[\t\n\r]/g, "").replace(/^[\u0000-\u0020]+|[\u0000-\u0020]+$/g, "");
  const match = /^([a-zA-Z][a-zA-Z0-9+.-]*):/.exec(normalized);
  if (!match) return href;
  return allowedSchemes.has(match[1].toLowerCase()) ? href : undefined;
}
