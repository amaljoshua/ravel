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
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-[#171717] border-r border-white/[0.08] flex flex-col transition-transform duration-200 ease-out lg:static lg:z-auto ${
          open ? "translate-x-0" : "-translate-x-full lg:hidden"
        }`}
        aria-label="Saved PDF threads"
      >
        <div className="h-14 px-3.5 flex items-center justify-between shrink-0">
          <span className="text-xs font-medium text-[#9B9B9B]">
            PDF Threads
          </span>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#9B9B9B] hover:text-[#ECECEC] hover:bg-[#262626] lg:hidden cursor-pointer"
            aria-label="Close sidebar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-2.5 pb-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              onNewChat();
              if (window.innerWidth < 1024) onClose();
            }}
            className="w-full inline-flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm font-medium text-[#ECECEC] hover:bg-[#262626] transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[#ECECEC]" />
            New PDF Chat
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-2.5 pb-3 space-y-0.5">
          {!user ? (
            <div className="mt-2 rounded-xl bg-[#212121] border border-white/[0.08] p-3 text-xs text-[#9B9B9B] leading-relaxed">
              Guest chats live only in this browser session.{" "}
              <Link
                href="/signup"
                className="text-[#ECECEC] underline decoration-white/30 underline-offset-2 hover:decoration-white font-medium"
              >
                Sign up
              </Link>{" "}
              to save PDF threads and unlock 40 questions/day across devices.
            </div>
          ) : threads.length === 0 ? (
            <p className="px-2.5 py-4 text-xs text-[#9B9B9B]">
              Your uploaded PDFs will appear here, labeled by title and date.
            </p>
          ) : (
            threads.map((thread) => {
              const isActive = thread.id === activeDocumentId;
              return (
                <div
                  key={thread.id}
                  className={`group flex items-center gap-2 rounded-lg px-2.5 py-2 transition-colors ${
                    isActive ? "bg-[#262626]" : "hover:bg-[#262626]"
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
                    <FileText className="w-4 h-4 mt-0.5 shrink-0 text-[#9B9B9B]" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-[#ECECEC]">
                        {thread.title}
                      </p>
                      <p className="text-[11px] text-[#9B9B9B]">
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
                    className="opacity-70 sm:opacity-0 sm:group-hover:opacity-100 p-1.5 rounded-lg text-[#9B9B9B] hover:text-red-400 hover:bg-[#2F2F2F] transition-all cursor-pointer"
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
          <div className="p-3 border-t border-white/[0.08] flex items-center justify-between gap-2 shrink-0">
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-[#ECECEC]">
                {user.displayName || user.email || "Signed in"}
              </p>
              {user.email && user.displayName && (
                <p className="truncate text-[11px] text-[#9B9B9B]">
                  {user.email}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={onSignOut}
              className="p-2 rounded-lg text-[#9B9B9B] hover:text-[#ECECEC] hover:bg-[#262626] transition-colors cursor-pointer"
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
