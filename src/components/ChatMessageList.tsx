"use client";

import { useState } from "react";
import { Check, ChevronDown, ChevronUp, Copy, FileText, Sparkles } from "lucide-react";
import { MarkdownRenderer } from "@/components/MarkdownRenderer";
import { STARTER_PROMPTS } from "@/lib/constants";
import type { ActiveDocument, ChatMessage } from "@/types/ravel";

interface ChatMessageListProps {
  activeDocument: ActiveDocument;
  messages: ChatMessage[];
  isStreaming: boolean;
  onSelectStarterPrompt: (prompt: string) => void;
}

export function ChatMessageList({
  activeDocument,
  messages,
  isStreaming,
  onSelectStarterPrompt,
}: ChatMessageListProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [expandedCitations, setExpandedCitations] = useState<
    Record<string, number | null>
  >({});

  function handleCopy(msgId: string, text: string) {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedId(msgId);
      setTimeout(() => {
        setCopiedId((prev) => (prev === msgId ? null : prev));
      }, 1800);
    });
  }

  function toggleCitation(msgId: string, page: number) {
    setExpandedCitations((prev) => ({
      ...prev,
      [msgId]: prev[msgId] === page ? null : page,
    }));
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 space-y-7">
      {/* Mobile PDF pill */}
      <div className="md:hidden flex items-center justify-between gap-2 rounded-2xl border border-white/[0.08] bg-[#2A2A2A] px-3.5 py-2 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <FileText className="w-3.5 h-3.5 text-[#9B9B9B] shrink-0" />
          <span className="truncate font-medium text-[#ECECEC]">
            {activeDocument.title}
          </span>
        </div>
        <span className="shrink-0 text-[11px] text-[#9B9B9B]">
          {activeDocument.pageCount}{" "}
          {activeDocument.pageCount === 1 ? "page" : "pages"} indexed
        </span>
      </div>

      {activeDocument.chunksPurged && (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs sm:text-sm text-amber-200">
          Document text older than 30 days was automatically purged to keep
          storage lean. Your chat history remains intact—re-upload the PDF to
          ask new questions.
        </div>
      )}

      {/* Starter prompt chips when PDF is freshly loaded */}
      {messages.length === 0 && !activeDocument.chunksPurged && (
        <div className="rounded-2xl border border-white/[0.08] bg-[#2A2A2A] p-5 sm:p-6">
          <div className="flex items-center gap-2 text-xs font-medium text-[#9B9B9B] mb-2">
            <Sparkles className="w-3.5 h-3.5 text-[#ECECEC]" />
            Ready to answer from {activeDocument.pageCount}{" "}
            {activeDocument.pageCount === 1 ? "page" : "pages"}
          </div>
          <h2 className="text-base sm:text-lg font-semibold text-[#ECECEC]">
            {activeDocument.title}
          </h2>
          <p className="mt-1 text-sm text-[#9B9B9B]">
            Ask anything below, or start with a quick prompt:
          </p>

          <div className="mt-4 flex flex-wrap gap-2">
            {STARTER_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => onSelectStarterPrompt(prompt)}
                className="rounded-full border border-white/[0.08] bg-[#2F2F2F] hover:bg-[#3A3A3A] px-3.5 py-2 text-xs sm:text-sm font-medium text-[#ECECEC] transition-colors cursor-pointer"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Conversation messages */}
      {messages.map((msg, index) => {
        const isLast = index === messages.length - 1;
        const expandedPage = expandedCitations[msg.id] ?? null;
        const activeQuote =
          msg.citations?.find((c) => c.page === expandedPage) ?? null;

        if (msg.role === "user") {
          return (
            <div key={msg.id} className="flex justify-end">
              <div className="max-w-[85%] sm:max-w-[75%] rounded-3xl bg-[#2F2F2F] px-5 py-3 text-[15px] leading-relaxed text-[#ECECEC]">
                {msg.content}
              </div>
            </div>
          );
        }

        return (
          <div key={msg.id} className="w-full space-y-3">
            {/* Borderless ChatGPT-style response directly on #212121 canvas */}
            <div className="text-[15px] leading-7 text-[#ECECEC]">
              {msg.content ? (
                <MarkdownRenderer content={msg.content} />
              ) : (
                <span className="inline-flex items-center gap-2 text-sm text-[#9B9B9B]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#ECECEC] animate-pulse" />
                  Searching document excerpts...
                </span>
              )}
            </div>

            {/* Subtle monochrome copy icon + clickable source pills underneath */}
            {(msg.content || (msg.citations && msg.citations.length > 0)) && (
              <div className="space-y-3 pt-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  {msg.content && !(isStreaming && isLast) && (
                    <button
                      type="button"
                      onClick={() => handleCopy(msg.id, msg.content)}
                      className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs text-[#9B9B9B] hover:text-[#ECECEC] hover:bg-[#2F2F2F] transition-colors cursor-pointer"
                      aria-label="Copy answer"
                      title="Copy answer"
                    >
                      {copiedId === msg.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#ECECEC]" />
                          <span className="text-[#ECECEC]">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  )}

                  {msg.citations && msg.citations.length > 0 && (
                    <>
                      <span className="text-[11px] font-medium text-[#9B9B9B] ml-1">
                        Sources
                      </span>
                      {msg.citations.map((citation) => {
                        const isExpanded = expandedPage === citation.page;
                        return (
                          <button
                            key={citation.page}
                            type="button"
                            onClick={() => toggleCitation(msg.id, citation.page)}
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                              isExpanded
                                ? "bg-[#3A3A3A] text-white border border-white/20"
                                : "bg-[#2F2F2F] hover:bg-[#3A3A3A] text-[#ECECEC] border border-white/[0.08]"
                            }`}
                          >
                            Page {citation.page}
                            {isExpanded ? (
                              <ChevronUp className="w-3 h-3" />
                            ) : (
                              <ChevronDown className="w-3 h-3" />
                            )}
                          </button>
                        );
                      })}
                    </>
                  )}
                </div>

                {activeQuote && (
                  <div className="rounded-2xl border border-white/[0.08] bg-[#262626] p-4 text-xs sm:text-sm leading-relaxed text-[#D4D4D4]">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-[#9B9B9B] mb-1.5">
                      Quoted from Page {activeQuote.page}
                    </div>
                    <p className="italic">&ldquo;{activeQuote.quote}&rdquo;</p>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
