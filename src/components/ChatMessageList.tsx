"use client";

import { useState } from "react";
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  FileText,
  Sparkles,
} from "lucide-react";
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
    <div className="mx-auto w-full max-w-3xl px-4 py-6 space-y-6">
      {/* Mobile PDF pill (desktop shows in TopBar) */}
      <div className="md:hidden flex items-center justify-between gap-2 rounded-xl border border-[#1F2937] bg-[#131822] px-3 py-2 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <FileText className="w-3.5 h-3.5 text-[#3B82F6] shrink-0" />
          <span className="truncate font-medium text-[#F8FAFC]">
            {activeDocument.title}
          </span>
        </div>
        <span className="shrink-0 rounded-full bg-[#3B82F6]/15 px-2 py-0.5 text-[11px] font-medium text-[#60A5FA]">
          {activeDocument.pageCount}{" "}
          {activeDocument.pageCount === 1 ? "page" : "pages"} indexed
        </span>
      </div>

      {activeDocument.chunksPurged && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs sm:text-sm text-amber-200">
          Document text older than 30 days was automatically purged to keep
          storage lean. Your chat history remains intact—re-upload the PDF to
          ask new questions.
        </div>
      )}

      {/* Starter prompt chips when PDF is freshly loaded */}
      {messages.length === 0 && !activeDocument.chunksPurged && (
        <div className="rounded-2xl border border-[#1F2937] bg-[#131822] p-5 sm:p-6">
          <div className="flex items-center gap-2 text-xs font-medium text-[#60A5FA] mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            Ready to answer from {activeDocument.pageCount}{" "}
            {activeDocument.pageCount === 1 ? "page" : "pages"}
          </div>
          <h2 className="text-base sm:text-lg font-semibold text-[#F8FAFC]">
            {activeDocument.title}
          </h2>
          <p className="mt-1 text-sm text-[#94A3B8]">
            Ask anything in the bar below, or start with a quick prompt:
          </p>

          <div className="mt-4 flex flex-wrap gap-2">
            {STARTER_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => onSelectStarterPrompt(prompt)}
                className="rounded-full border border-[#1F2937] bg-[#0B0E14] hover:border-[#3B82F6]/60 hover:bg-[#3B82F6]/10 px-3.5 py-2 text-xs sm:text-sm font-medium text-[#F8FAFC] transition-colors cursor-pointer"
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
              <div className="max-w-[85%] sm:max-w-[75%] rounded-2xl rounded-tr-sm bg-[#3B82F6] px-4 py-3 text-sm sm:text-[15px] leading-relaxed text-white shadow-sm">
                {msg.content}
              </div>
            </div>
          );
        }

        return (
          <div key={msg.id} className="flex justify-start">
            <div className="w-full rounded-2xl border border-[#1F2937] bg-[#131822] px-4 py-4 sm:px-5 sm:py-4">
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#94A3B8]">
                  <BookOpen className="w-3.5 h-3.5 text-[#3B82F6]" />
                  Ravel
                </div>

                {msg.content && !(isStreaming && isLast) && (
                  <button
                    type="button"
                    onClick={() => handleCopy(msg.id, msg.content)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#1F2937] bg-[#0B0E14]/70 hover:bg-[#171E2B] px-2.5 py-1 text-[11px] font-medium text-[#94A3B8] hover:text-[#F8FAFC] transition-colors cursor-pointer"
                  >
                    {copiedId === msg.id ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-400" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        Copy Answer
                      </>
                    )}
                  </button>
                )}
              </div>

              <div className="text-sm sm:text-[15px] leading-relaxed text-[#F8FAFC] whitespace-pre-wrap">
                {msg.content || (
                  <span className="inline-flex items-center gap-1.5 text-[#94A3B8]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#3B82F6] animate-pulse" />
                    Searching document excerpts...
                  </span>
                )}
              </div>

              {/* Clickable source pills */}
              {msg.citations && msg.citations.length > 0 && (
                <div className="mt-4 pt-3 border-t border-[#1F2937]/80">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-medium uppercase tracking-wide text-[#94A3B8]">
                      Sources:
                    </span>
                    {msg.citations.map((citation) => {
                      const isExpanded = expandedPage === citation.page;
                      return (
                        <button
                          key={citation.page}
                          type="button"
                          onClick={() => toggleCitation(msg.id, citation.page)}
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                            isExpanded
                              ? "border-[#3B82F6] bg-[#3B82F6]/20 text-[#93C5FD]"
                              : "border-[#1F2937] bg-[#0B0E14] text-[#94A3B8] hover:border-[#3B82F6]/50 hover:text-[#F8FAFC]"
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
                  </div>

                  {activeQuote && (
                    <div className="mt-3 rounded-xl border border-[#1F2937] bg-[#0B0E14] p-3.5 text-xs sm:text-sm leading-relaxed text-[#CBD5E1]">
                      <div className="text-[11px] font-semibold text-[#60A5FA] mb-1">
                        Quoted from Page {activeQuote.page}
                      </div>
                      <p className="italic">&ldquo;{activeQuote.quote}&rdquo;</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
