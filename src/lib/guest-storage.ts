import { GUEST_QUESTION_LIMIT } from "@/lib/constants";
import type { ActiveDocument, ChatMessage } from "@/types/ravel";

const GUEST_COUNT_KEY = "ravel_guest_question_count";
const GUEST_DOC_KEY = "ravel_guest_active_doc";
const GUEST_MESSAGES_KEY = "ravel_guest_messages";
const GUEST_DISMISSED_KEY = "ravel_guest_card_dismissed";
const BYO_GEMINI_KEY = "ravel_user_gemini_api_key";

export function getGuestQuestionCount(): number {
  if (typeof window === "undefined") return 0;
  const raw = window.localStorage.getItem(GUEST_COUNT_KEY);
  const parsed = Number.parseInt(raw ?? "0", 10);
  if (Number.isNaN(parsed) || parsed < 0) return 0;
  return Math.min(parsed, GUEST_QUESTION_LIMIT);
}

export function setGuestQuestionCount(count: number): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(
    GUEST_COUNT_KEY,
    String(Math.max(0, Math.min(count, GUEST_QUESTION_LIMIT)))
  );
}

export function incrementGuestQuestionCount(): number {
  const next = Math.min(getGuestQuestionCount() + 1, GUEST_QUESTION_LIMIT);
  setGuestQuestionCount(next);
  return next;
}

export function getGuestActiveDocument(): ActiveDocument | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(GUEST_DOC_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as ActiveDocument;
  } catch {
    return null;
  }
}

export function saveGuestActiveDocument(doc: ActiveDocument | null): void {
  if (typeof window === "undefined") return;
  if (!doc) {
    window.localStorage.removeItem(GUEST_DOC_KEY);
    return;
  }
  window.localStorage.setItem(GUEST_DOC_KEY, JSON.stringify(doc));
}

export function getGuestMessages(): ChatMessage[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(GUEST_MESSAGES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ChatMessage[]) : [];
  } catch {
    return [];
  }
}

export function saveGuestMessages(messages: ChatMessage[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(GUEST_MESSAGES_KEY, JSON.stringify(messages));
}

export function clearGuestWorkspace(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(GUEST_DOC_KEY);
  window.localStorage.removeItem(GUEST_MESSAGES_KEY);
  window.localStorage.removeItem(GUEST_COUNT_KEY);
  window.localStorage.removeItem(GUEST_DISMISSED_KEY);
}

export function getGuestCardDismissed(): boolean {
  if (typeof window === "undefined") return false;
  return window.localStorage.getItem(GUEST_DISMISSED_KEY) === "1";
}

export function setGuestCardDismissed(dismissed: boolean): void {
  if (typeof window === "undefined") return;
  if (dismissed) {
    window.localStorage.setItem(GUEST_DISMISSED_KEY, "1");
  } else {
    window.localStorage.removeItem(GUEST_DISMISSED_KEY);
  }
}

export function getStoredByoGeminiKey(): string {
  if (typeof window === "undefined") return "";
  return window.localStorage.getItem(BYO_GEMINI_KEY) ?? "";
}

export function saveStoredByoGeminiKey(key: string): void {
  if (typeof window === "undefined") return;
  const trimmed = key.trim();
  if (!trimmed) {
    window.localStorage.removeItem(BYO_GEMINI_KEY);
  } else {
    window.localStorage.setItem(BYO_GEMINI_KEY, trimmed);
  }
}
