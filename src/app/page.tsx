"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import { ChatMessageList } from "@/components/ChatMessageList";
import { ComposerBar } from "@/components/ComposerBar";
import { EmptyPdfState } from "@/components/EmptyPdfState";
import { FloatingLimitCard } from "@/components/FloatingLimitCard";
import { SettingsModal } from "@/components/SettingsModal";
import { Sidebar } from "@/components/Sidebar";
import { TopBar } from "@/components/TopBar";
import { WelcomeScreen } from "@/components/WelcomeScreen";
import {
  DAILY_USER_LIMIT,
  GUEST_QUESTION_LIMIT,
  RESET_TIME_LABEL,
  SAMPLE_PDF_PATH,
  SAMPLE_PDF_TITLE,
} from "@/lib/constants";
import {
  getFirebaseClientAuth,
  isFirebaseClientConfigured,
  signOutFirebase,
} from "@/lib/firebase-client";
import {
  clearGuestWorkspace,
  getGuestActiveDocument,
  getGuestCardDismissed,
  getGuestMessages,
  getGuestQuestionCount,
  getStoredByoGeminiKey,
  incrementGuestQuestionCount,
  saveGuestActiveDocument,
  saveGuestMessages,
  saveStoredByoGeminiKey,
  setGuestCardDismissed,
} from "@/lib/guest-storage";
import { extractPdfInBrowser } from "@/lib/pdf-client";
import { rankChunksBM25 } from "@/lib/retrieval";
import type {
  ActiveDocument,
  AuthUserProfile,
  ChatMessage,
  Citation,
  DocumentThread,
  UsageStatus,
} from "@/types/ravel";

const GUEST_ENTERED_KEY = "ravel_guest_mode_entered";

function createLocalId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export default function HomePage() {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<AuthUserProfile | null>(null);
  const [enteredGuest, setEnteredGuest] = useState(false);

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [threads, setThreads] = useState<DocumentThread[]>([]);
  const [activeDocument, setActiveDocument] = useState<ActiveDocument | null>(
    null
  );
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const [isIndexing, setIsIndexing] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [chatError, setChatError] = useState<string | null>(null);

  const [inputValue, setInputValue] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  // Quota & floating card state
  const [guestCount, setGuestCount] = useState(0);
  const [guestDismissed, setGuestDismissed] = useState(false);
  const [usage, setUsage] = useState<UsageStatus | null>(null);
  const [dailyLimitDismissed, setDailyLimitDismissed] = useState(false);

  // Settings modal (BYO Gemini key)
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [byoKey, setByoKey] = useState("");

  // Set default desktop sidebar open & hydrate local storage state
  useEffect(() => {
    if (typeof window !== "undefined") {
      const handleMediaChange = (e: MediaQueryListEvent) => {
        if (!e.matches) {
          setSidebarOpen(false);
        }
      };
      const mq = window.matchMedia("(min-width: 1024px)");
      if (mq.matches) {
        setSidebarOpen(true);
      }
      mq.addEventListener("change", handleMediaChange);
      setGuestCount(getGuestQuestionCount());
      setGuestDismissed(getGuestCardDismissed());
      setByoKey(getStoredByoGeminiKey());

      const storedDoc = getGuestActiveDocument();
      const storedMsgs = getGuestMessages();
      const hasEntered =
        window.sessionStorage.getItem(GUEST_ENTERED_KEY) === "1" ||
        Boolean(storedDoc);

      if (hasEntered) {
        setEnteredGuest(true);
      }
      if (storedDoc) {
        setActiveDocument(storedDoc);
        setMessages(storedMsgs);
      }
      return () => mq.removeEventListener("change", handleMediaChange);
    }
  }, []);

  const loadAuthenticatedWorkspace = useCallback(
    async (user: User, preferredDocId?: string | null) => {
      try {
        const token = await user.getIdToken();
        const res = await fetch("/api/documents", {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) return;
        const data = (await res.json()) as {
          documents?: DocumentThread[];
          usage?: UsageStatus;
        };
        const docs = data.documents ?? [];
        setThreads(docs);
        if (data.usage) setUsage(data.usage);

        const targetId =
          preferredDocId ||
          (typeof window !== "undefined"
            ? new URLSearchParams(window.location.search).get("doc")
            : null);

        if (targetId) {
          const detailRes = await fetch(
            `/api/documents/${encodeURIComponent(targetId)}`,
            { headers: { Authorization: `Bearer ${token}` } }
          );
          if (detailRes.ok) {
            const detail = (await detailRes.json()) as {
              document: ActiveDocument;
              messages: ChatMessage[];
            };
            setActiveDocument(detail.document);
            setMessages(detail.messages ?? []);
          }
          if (typeof window !== "undefined") {
            const url = new URL(window.location.href);
            url.searchParams.delete("doc");
            window.history.replaceState({}, "", url.pathname);
          }
        }
      } catch {
        // Keep UI usable even if Neon isn't configured yet
      }
    },
    []
  );

  // Listen to Firebase Auth state
  useEffect(() => {
    if (!isFirebaseClientConfigured()) {
      setAuthReady(true);
      return;
    }
    const auth = getFirebaseClientAuth();
    if (!auth) {
      setAuthReady(true);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        setUserProfile({
          uid: user.uid,
          email: user.email,
          displayName: user.displayName,
          photoURL: user.photoURL,
        });
        setAuthReady(true);
        await loadAuthenticatedWorkspace(user);
      } else {
        setUserProfile(null);
        setThreads([]);
        setUsage(null);
        setAuthReady(true);
      }
    });

    return () => unsubscribe();
  }, [loadAuthenticatedWorkspace]);

  // Auto-scroll conversation canvas smoothly when messages or bottom cards change
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const raf = window.requestAnimationFrame(() => {
      el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    });
    return () => window.cancelAnimationFrame(raf);
  }, [messages, guestCount, guestDismissed, dailyLimitDismissed]);

  // Persist guest messages/doc whenever they change in guest mode
  useEffect(() => {
    if (!firebaseUser && enteredGuest) {
      saveGuestActiveDocument(activeDocument);
      saveGuestMessages(messages);
    }
  }, [activeDocument, messages, firebaseUser, enteredGuest]);

  async function handleIndexParsedPdf(parsed: {
    title: string;
    pageCount: number;
    chunks: ActiveDocument["chunks"];
    isSample?: boolean;
  }) {
    setPdfError(null);
    setChatError(null);

    const newDoc: ActiveDocument = {
      id: createLocalId(),
      title: parsed.title,
      pageCount: parsed.pageCount,
      chunks: parsed.chunks,
      isSample: parsed.isSample,
      createdAt: new Date().toISOString(),
    };

    if (firebaseUser) {
      try {
        const token = await firebaseUser.getIdToken();
        const res = await fetch("/api/documents", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            title: newDoc.title,
            pageCount: newDoc.pageCount,
            chunks: newDoc.chunks,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as { document: DocumentThread };
          newDoc.id = data.document.id;
          newDoc.createdAt = data.document.createdAt;
          setThreads((prev) => [data.document, ...prev]);
        }
      } catch {
        // Fallback to in-memory active doc if DB is temporarily unavailable
      }
    }

    setActiveDocument(newDoc);
    setMessages([]);
  }

  async function handleSelectFile(file: File) {
    setIsIndexing(true);
    setPdfError(null);
    try {
      const parsed = await extractPdfInBrowser(file);
      await handleIndexParsedPdf({ ...parsed, isSample: false });
    } catch (err) {
      setPdfError(
        err instanceof Error ? err.message : "Unable to read this PDF."
      );
    } finally {
      setIsIndexing(false);
    }
  }

  async function handleLoadSamplePdf() {
    setIsIndexing(true);
    setPdfError(null);
    try {
      const res = await fetch(SAMPLE_PDF_PATH);
      if (!res.ok) {
        throw new Error("Sample PDF could not be loaded.");
      }
      const buffer = await res.arrayBuffer();
      const parsed = await extractPdfInBrowser(buffer, SAMPLE_PDF_TITLE);
      await handleIndexParsedPdf({ ...parsed, isSample: true });
    } catch (err) {
      setPdfError(
        err instanceof Error ? err.message : "Failed to index sample PDF."
      );
    } finally {
      setIsIndexing(false);
    }
  }

  async function handleSelectThread(documentId: string) {
    if (!firebaseUser) return;
    setPdfError(null);
    setChatError(null);
    try {
      const token = await firebaseUser.getIdToken();
      const res = await fetch(
        `/api/documents/${encodeURIComponent(documentId)}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (!res.ok) return;
      const data = (await res.json()) as {
        document: ActiveDocument;
        messages: ChatMessage[];
      };
      setActiveDocument(data.document);
      setMessages(data.messages ?? []);
    } catch {
      setChatError("Could not load that thread right now.");
    }
  }

  async function handleDeleteThread(documentId: string) {
    if (!firebaseUser) return;
    try {
      const token = await firebaseUser.getIdToken();
      await fetch(`/api/documents/${encodeURIComponent(documentId)}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      setThreads((prev) => prev.filter((t) => t.id !== documentId));
      if (activeDocument?.id === documentId) {
        setActiveDocument(null);
        setMessages([]);
      }
    } catch {
      // Ignore transient errors
    }
  }

  async function handleSendMessage(overridePrompt?: string) {
    const question = (overridePrompt ?? inputValue).trim();
    if (!question || !activeDocument || isStreaming) return;

    if (activeDocument.chunksPurged || activeDocument.chunks.length === 0) {
      setChatError(
        "This document's text chunks are unavailable. Please upload the PDF again to ask new questions."
      );
      return;
    }

    // Guest limit check before sending 3rd question
    if (!firebaseUser && guestCount >= GUEST_QUESTION_LIMIT) {
      setGuestDismissed(false);
      setGuestCardDismissed(false);
      return;
    }

    // Signed-in daily quota check (unless BYO key is present)
    if (
      firebaseUser &&
      !byoKey &&
      usage &&
      usage.remaining <= 0
    ) {
      setDailyLimitDismissed(false);
      return;
    }

    setChatError(null);
    if (!overridePrompt) setInputValue("");

    const userMsg: ChatMessage = {
      id: createLocalId(),
      role: "user",
      content: question,
      createdAt: new Date().toISOString(),
    };
    const assistantMsgId = createLocalId();
    const assistantMsg: ChatMessage = {
      id: assistantMsgId,
      role: "assistant",
      content: "",
      citations: [],
      createdAt: new Date().toISOString(),
    };

    const historyPayload = messages.slice(-6).map((m) => ({
      role: m.role,
      content: m.content,
    }));

    setMessages((prev) => [...prev, userMsg, assistantMsg]);
    setIsStreaming(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const topChunks = rankChunksBM25(question, activeDocument.chunks, 5);
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (firebaseUser) {
        const token = await firebaseUser.getIdToken();
        headers.Authorization = `Bearer ${token}`;
      }

      const res = await fetch("/api/chat", {
        method: "POST",
        headers,
        signal: controller.signal,
        body: JSON.stringify({
          question,
          chunks: topChunks,
          history: historyPayload,
          documentId: firebaseUser ? activeDocument.id : null,
          byoApiKey: byoKey || null,
        }),
      });

      if (!res.ok) {
        const errBody = (await res.json().catch(() => ({}))) as {
          error?: string;
          message?: string;
          usage?: UsageStatus;
        };

        // Remove empty assistant placeholder and restore input on pre-stream block
        setMessages((prev) =>
          prev.filter((m) => m.id !== assistantMsgId && m.id !== userMsg.id)
        );
        if (!overridePrompt) setInputValue(question);

        if (errBody.error === "GUEST_LIMIT_REACHED") {
          setGuestCount(GUEST_QUESTION_LIMIT);
          setGuestDismissed(false);
          setGuestCardDismissed(false);
          return;
        }

        if (errBody.error === "DAILY_LIMIT_REACHED") {
          if (errBody.usage) setUsage(errBody.usage);
          setDailyLimitDismissed(false);
          return;
        }

        setChatError(
          errBody.message || errBody.error || "Unable to generate an answer."
        );
        return;
      }

      if (!res.body) {
        throw new Error("Streaming body is empty.");
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let sseBuffer = "";
      let currentEvent = "message";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        sseBuffer += decoder.decode(value, { stream: true });
        const lines = sseBuffer.split(/\r?\n/);
        sseBuffer = lines.pop() ?? "";

        for (const line of lines) {
          if (line.startsWith("event:")) {
            currentEvent = line.slice(6).trim();
          } else if (line.startsWith("data:")) {
            const rawData = line.slice(5).trim();
            if (!rawData) continue;
            try {
              const payload = JSON.parse(rawData) as {
                text?: string;
                citations?: Citation[];
                usage?: UsageStatus;
                message?: string;
              };

              if (currentEvent === "meta" && payload.usage) {
                setUsage(payload.usage);
              } else if (currentEvent === "token" && payload.text) {
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantMsgId
                      ? { ...m, content: m.content + payload.text }
                      : m
                  )
                );
              } else if (currentEvent === "replace" && payload.text) {
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantMsgId
                      ? { ...m, content: payload.text ?? m.content }
                      : m
                  )
                );
              } else if (currentEvent === "citations" && payload.citations) {
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantMsgId
                      ? { ...m, citations: payload.citations }
                      : m
                  )
                );
              } else if (currentEvent === "done") {
                if (payload.usage) setUsage(payload.usage);
                if (payload.citations) {
                  setMessages((prev) =>
                    prev.map((m) =>
                      m.id === assistantMsgId
                        ? { ...m, citations: payload.citations }
                        : m
                    )
                  );
                }
              } else if (currentEvent === "error" && payload.message) {
                setChatError(payload.message);
              }
            } catch {
              // Ignore malformed partial SSE frames
            }
          }
        }
      }

      // Increment guest counter after completing a guest Q&A
      if (!firebaseUser) {
        const updatedCount = incrementGuestQuestionCount();
        setGuestCount(updatedCount);
        if (updatedCount >= GUEST_QUESTION_LIMIT) {
          setGuestDismissed(false);
          setGuestCardDismissed(false);
        }
      }
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        setChatError(
          err instanceof Error ? err.message : "Failed to stream answer."
        );
      }
    } finally {
      abortControllerRef.current = null;
      setIsStreaming(false);
    }
  }

  function handleStopStreaming() {
    abortControllerRef.current?.abort();
    setIsStreaming(false);
  }

  function handleContinueAsGuest() {
    if (typeof window !== "undefined") {
      window.sessionStorage.setItem(GUEST_ENTERED_KEY, "1");
    }
    setEnteredGuest(true);
  }

  async function handleSignOut() {
    await signOutFirebase();
    clearGuestWorkspace();
    if (typeof window !== "undefined") {
      window.sessionStorage.removeItem(GUEST_ENTERED_KEY);
    }
    setActiveDocument(null);
    setMessages([]);
    setEnteredGuest(false);
  }

  function handleNewChat() {
    setActiveDocument(null);
    setMessages([]);
    setPdfError(null);
    setChatError(null);
    if (!firebaseUser) {
      saveGuestActiveDocument(null);
      saveGuestMessages([]);
    }
  }

  // Wait briefly for Firebase auth hydration before choosing Welcome vs Workspace
  if (!authReady) {
    return (
      <div className="min-h-dvh bg-[#0B0E14] flex items-center justify-center text-sm text-[#94A3B8]">
        Loading Ravel...
      </div>
    );
  }

  // Welcome screen on `/` when not signed in and not yet entered guest mode
  if (!firebaseUser && !enteredGuest) {
    return <WelcomeScreen onContinueAsGuest={handleContinueAsGuest} />;
  }

  const showGuestCard =
    !firebaseUser && guestCount >= GUEST_QUESTION_LIMIT && !guestDismissed;
  const showDailyLimitCard =
    Boolean(firebaseUser) &&
    !byoKey &&
    Boolean(usage && usage.remaining <= 0) &&
    !dailyLimitDismissed;

  const guestRemaining = Math.max(0, GUEST_QUESTION_LIMIT - guestCount);

  return (
    <div className="h-dvh flex flex-col overflow-hidden bg-[#0B0E14] text-[#F8FAFC]">
      <TopBar
        onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
        activeDocument={activeDocument}
        user={userProfile}
        usage={
          usage ??
          (firebaseUser
            ? {
                limit: DAILY_USER_LIMIT,
                used: 0,
                remaining: DAILY_USER_LIMIT,
                resetLabel: RESET_TIME_LABEL,
                usageDatePt: "",
              }
            : null)
        }
        guestRemaining={guestRemaining}
        hasByoKey={Boolean(byoKey)}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <div className="flex-1 flex min-h-0 overflow-hidden">
        <Sidebar
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          user={userProfile}
          threads={threads}
          activeDocumentId={activeDocument?.id ?? null}
          onNewChat={handleNewChat}
          onSelectThread={handleSelectThread}
          onDeleteThread={handleDeleteThread}
          onSignOut={handleSignOut}
        />

        <main className="flex-1 flex flex-col min-w-0 min-h-0">
          {/* Scrollable conversation canvas */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto flex flex-col">
            {!activeDocument ? (
              <EmptyPdfState
                isIndexing={isIndexing}
                error={pdfError}
                onSelectFile={handleSelectFile}
                onLoadSample={handleLoadSamplePdf}
              />
            ) : (
              <ChatMessageList
                activeDocument={activeDocument}
                messages={messages}
                isStreaming={isStreaming}
                onSelectStarterPrompt={(prompt) => handleSendMessage(prompt)}
              />
            )}

            {chatError && (
              <div className="mx-auto w-full max-w-3xl px-4 pb-4">
                <div
                  role="alert"
                  className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs sm:text-sm text-red-200"
                >
                  {chatError}
                </div>
              </div>
            )}
          </div>

          {/* Bottom Dock: Floating limit card above Composer bar (never overlaps) */}
          <div className="shrink-0 bg-[#0B0E14]/95 backdrop-blur pt-2">
            {showGuestCard && (
              <FloatingLimitCard
                mode="guest"
                onDismiss={() => {
                  setGuestDismissed(true);
                  setGuestCardDismissed(true);
                }}
                onOpenSettings={() => setSettingsOpen(true)}
              />
            )}

            {showDailyLimitCard && (
              <FloatingLimitCard
                mode="daily-limit"
                resetLabel={usage?.resetLabel}
                onDismiss={() => setDailyLimitDismissed(true)}
                onOpenSettings={() => setSettingsOpen(true)}
              />
            )}

            <ComposerBar
              value={inputValue}
              onChange={setInputValue}
              onSubmit={() => handleSendMessage()}
              onStop={handleStopStreaming}
              onAttachPdf={handleSelectFile}
              isStreaming={isStreaming}
              disabled={!activeDocument || isIndexing}
              placeholder={
                !activeDocument
                  ? "Upload a PDF or try the sample PDF above to ask questions..."
                  : !firebaseUser && guestCount >= GUEST_QUESTION_LIMIT
                  ? "Sign up to keep asking questions..."
                  : "Ask a question about this PDF..."
              }
            />
          </div>
        </main>
      </div>

      <SettingsModal
        open={settingsOpen}
        initialKey={byoKey}
        onClose={() => setSettingsOpen(false)}
        onSave={(key) => {
          saveStoredByoGeminiKey(key);
          setByoKey(key);
        }}
      />
    </div>
  );
}
