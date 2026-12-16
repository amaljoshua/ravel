export const MAX_PDF_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_PDF_PAGES = 100;
export const MIN_CHARS_PER_PAGE_THRESHOLD = 20;

export const GUEST_QUESTION_LIMIT = 2;
export const DAILY_USER_LIMIT = 40;
export const RESET_TIME_LABEL = "1:30 PM IST (Midnight PT)";

export const SAMPLE_PDF_PATH = "/sample-ai-web-systems.pdf";
export const SAMPLE_PDF_TITLE = "AI & Modern Web Systems Brief.pdf";

export const STARTER_PROMPTS = [
  "Summarize key takeaways",
  "List key metrics & dates",
  "Quiz me on this",
] as const;

export const NOT_COVERED_PHRASE = "That isn't covered in this document.";

export function getModelFallbackChain(): string[] {
  const primary = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
  const defaults = [
    "gemini-3.5-flash-lite",
    "gemini-3.8-flash",
    "gemini-3.6-flash",
  ];
  return [primary, ...defaults.filter((m) => m !== primary)];
}
