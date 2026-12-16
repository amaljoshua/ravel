"use client";

import Link from "next/link";
import { FileText, KeyRound, PanelLeft } from "lucide-react";
import { RavelLogo } from "@/components/RavelLogo";
import type { ActiveDocument, AuthUserProfile, UsageStatus } from "@/types/ravel";

interface TopBarProps {
  onToggleSidebar: () => void;
  activeDocument: ActiveDocument | null;
  user: AuthUserProfile | null;
  usage: UsageStatus | null;
  guestRemaining: number;
  hasByoKey: boolean;
  onOpenSettings: () => void;
}

export function TopBar({
  onToggleSidebar,
  activeDocument,
  user,
  usage,
  guestRemaining,
  hasByoKey,
  onOpenSettings,
}: TopBarProps) {
  const quotaText = user
    ? hasByoKey
      ? "Own API Key"
      : `${usage?.remaining ?? 40}/${usage?.limit ?? 40} left today`
    : `${guestRemaining}/2 guest left`;

  const initials =
    user?.displayName?.trim().charAt(0).toUpperCase() ||
    user?.email?.trim().charAt(0).toUpperCase() ||
    "U";

  return (
    <header className="h-14 shrink-0 border-b border-[#1F2937] bg-[#0B0E14]/95 backdrop-blur px-3 sm:px-4 flex items-center justify-between gap-2">
      {/* Left: Sidebar toggle + Ravel logo */}
      <div className="flex items-center gap-2 min-w-0">
        <button
          type="button"
          onClick={onToggleSidebar}
          className="p-2 rounded-lg text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#131822] border border-transparent hover:border-[#1F2937] transition-colors cursor-pointer"
          aria-label="Toggle PDF threads sidebar"
        >
          <PanelLeft className="w-4 h-4" />
        </button>
        <RavelLogo size={26} />
      </div>

      {/* Center: Active PDF filename + page-count pill */}
      <div className="hidden md:flex items-center justify-center min-w-0 max-w-md">
        {activeDocument && (
          <div className="inline-flex items-center gap-2 rounded-full border border-[#1F2937] bg-[#131822] px-3 py-1 text-xs min-w-0">
            <FileText className="w-3.5 h-3.5 text-[#3B82F6] shrink-0" />
            <span className="truncate font-medium text-[#F8FAFC] max-w-[200px]">
              {activeDocument.title}
            </span>
            <span className="shrink-0 rounded-full bg-[#3B82F6]/15 px-2 py-0.5 text-[11px] font-medium text-[#60A5FA]">
              {activeDocument.pageCount}{" "}
              {activeDocument.pageCount === 1 ? "page" : "pages"} indexed
            </span>
          </div>
        )}
      </div>

      {/* Right: Quota pill + Settings + Avatar / Sign Up */}
      <div className="flex items-center gap-2 shrink-0">
        <span
          className="inline-flex items-center rounded-full border border-[#1F2937] bg-[#131822] px-2.5 py-1 text-[11px] sm:text-xs font-medium text-[#94A3B8]"
          title={
            user
              ? `Daily quota resets at ${usage?.resetLabel || "1:30 PM IST"}`
              : "Guest trial quota"
          }
        >
          {quotaText}
        </span>

        <button
          type="button"
          onClick={onOpenSettings}
          className={`p-2 rounded-lg border transition-colors cursor-pointer ${
            hasByoKey
              ? "border-[#3B82F6]/40 bg-[#3B82F6]/15 text-[#60A5FA]"
              : "border-[#1F2937] bg-[#131822] text-[#94A3B8] hover:text-[#F8FAFC]"
          }`}
          title="Gemini API Key Settings"
          aria-label="API Key Settings"
        >
          <KeyRound className="w-3.5 h-3.5" />
        </button>

        {user ? (
          user.photoURL ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={user.photoURL}
              alt={user.displayName || "User avatar"}
              className="w-8 h-8 rounded-full border border-[#1F2937] object-cover"
            />
          ) : (
            <div
              className="w-8 h-8 rounded-full bg-[#3B82F6] text-white text-xs font-semibold flex items-center justify-center"
              title={user.email || "Signed in"}
            >
              {initials}
            </div>
          )
        ) : (
          <Link
            href="/signup"
            className="rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] px-3 py-1.5 text-xs font-semibold text-white transition-colors"
          >
            Sign Up
          </Link>
        )}
      </div>
    </header>
  );
}
