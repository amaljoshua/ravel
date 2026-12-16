"use client";

import Link from "next/link";
import { FileText, LogOut, Plus, Trash2, X } from "lucide-react";
import type { AuthUserProfile, DocumentThread } from "@/types/ravel";

interface SidebarProps {
  open: boolean;
  onClose: () => void;
  user: AuthUserProfile | null;
  threads: DocumentThread[];
  activeDocumentId: string | null;
  onNewChat: () => void;
  onSelectThread: (id: string) => void;
  onDeleteThread: (id: string) => void;
  onSignOut: () => void;
}

function formatShortDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
    }).format(new Date(iso));
  } catch {
    return "";
  }
}

export function Sidebar({
  open,
  onClose,
  user,
  threads,
  activeDocumentId,
  onNewChat,
  onSelectThread,
  onDeleteThread,
  onSignOut,
}: SidebarProps) {
  return (
    <>
      {/* Mobile backdrop */}
      {open && (
        <div
          className="fixed inset-0 z-30 bg-black/60 backdrop-blur-xs lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-72 bg-[#131822] border-r border-[#1F2937] flex flex-col transition-transform duration-200 ease-out lg:static lg:z-auto ${
          open
            ? "translate-x-0"
            : "-translate-x-full lg:hidden"
        }`}
        aria-label="Saved PDF threads"
      >
        <div className="h-14 px-4 border-b border-[#1F2937] flex items-center justify-between shrink-0">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
            PDF Threads
          </span>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#1F2937]/60 lg:hidden cursor-pointer"
            aria-label="Close sidebar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              onNewChat();
              if (window.innerWidth < 1024) onClose();
            }}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-[#3B82F6]/40 bg-[#3B82F6]/12 hover:bg-[#3B82F6]/20 px-3.5 py-2.5 text-sm font-medium text-[#F8FAFC] transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[#3B82F6]" />
            New PDF Chat
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-3 pb-3 space-y-1">
          {!user ? (
            <div className="rounded-xl border border-[#1F2937] bg-[#0B0E14]/60 p-3.5 text-xs text-[#94A3B8] leading-relaxed">
              Guest chats live only in this browser session.{" "}
              <Link
                href="/signup"
                className="text-[#3B82F6] hover:underline font-medium"
              >
                Sign up
              </Link>{" "}
              to save PDF threads and unlock 40 questions/day across devices.
            </div>
          ) : threads.length === 0 ? (
            <p className="px-2 py-4 text-xs text-[#94A3B8]">
              Your uploaded PDFs will appear here, labeled by title and date.
            </p>
          ) : (
            threads.map((thread) => {
              const isActive = thread.id === activeDocumentId;
              return (
                <div
                  key={thread.id}
                  className={`group flex items-center gap-2 rounded-xl px-2.5 py-2 transition-colors ${
                    isActive
                      ? "bg-[#3B82F6]/15 border border-[#3B82F6]/35"
                      : "border border-transparent hover:bg-[#1F2937]/50"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onSelectThread(thread.id);
                      if (window.innerWidth < 1024) onClose();
                    }}
                    className="flex-1 min-w-0 text-left flex items-start gap-2.5 cursor-pointer"
                  >
                    <FileText
                      className={`w-4 h-4 mt-0.5 shrink-0 ${
                        isActive ? "text-[#3B82F6]" : "text-[#94A3B8]"
                      }`}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-[#F8FAFC]">
                        {thread.title}
                      </p>
                      <p className="text-[11px] text-[#94A3B8]">
                        {formatShortDate(thread.createdAt)} · {thread.pageCount}{" "}
                        {thread.pageCount === 1 ? "page" : "pages"}
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteThread(thread.id);
                    }}
                    className="opacity-70 sm:opacity-0 sm:group-hover:opacity-100 p-1.5 rounded-lg text-[#94A3B8] hover:text-red-400 hover:bg-[#1F2937] transition-all cursor-pointer"
                    aria-label={`Delete ${thread.title}`}
                    title="Delete thread"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })
          )}
        </div>

        {user && (
          <div className="p-3 border-t border-[#1F2937] flex items-center justify-between gap-2 shrink-0">
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-[#F8FAFC]">
                {user.displayName || user.email || "Signed in"}
              </p>
              {user.email && user.displayName && (
                <p className="truncate text-[11px] text-[#94A3B8]">
                  {user.email}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={onSignOut}
              className="p-2 rounded-lg text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#1F2937] transition-colors cursor-pointer"
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        )}
      </aside>
    </>
  );
}
