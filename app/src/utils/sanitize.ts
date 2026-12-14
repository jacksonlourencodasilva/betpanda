import DOMPurify, { type Config } from "dompurify";

const INLINE_CONFIG: Config = {
  ALLOWED_TAGS: ["strong", "em", "b", "i", "s"],
  ALLOWED_ATTR: [],
};

export function sanitizeInline(html: string): string {
  return DOMPurify.sanitize(html, INLINE_CONFIG);
}

export function sanitizeRichText(html: string): string {
  const clean = DOMPurify.sanitize(html);
  const div = document.createElement("div");
  div.innerHTML = clean;
  div.querySelectorAll("a[href]").forEach((anchor) => {
    anchor.setAttribute("rel", "noopener noreferrer");
    anchor.setAttribute("target", "_blank");
  });
  return div.innerHTML;
}
