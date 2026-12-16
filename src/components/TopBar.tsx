"use client";

import Link from "next/link";
import { KeyRound, PanelLeft } from "lucide-react";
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
    <header className="h-14 shrink-0 bg-[#212121] px-3 sm:px-4 flex items-center justify-between gap-2 border-b border-white/[0.08]">
      {/* Left: Sidebar toggle + Ravel logo */}
      <div className="flex items-center gap-2 min-w-0">
        <button
          type="button"
          onClick={onToggleSidebar}
          className="p-2 rounded-lg text-[#9B9B9B] hover:text-[#ECECEC] hover:bg-[#2F2F2F] transition-colors cursor-pointer"
          aria-label="Toggle PDF threads sidebar"
        >
          <PanelLeft className="w-4 h-4" />
        </button>
        <RavelLogo size={26} />
      </div>

      {/* Center: Active PDF title + muted page count */}
      <div className="hidden md:flex items-center justify-center min-w-0 max-w-md">
        {activeDocument && (
          <div className="inline-flex items-center gap-2 text-xs min-w-0">
            <span className="truncate font-medium text-[#ECECEC] max-w-[240px]">
              {activeDocument.title}
            </span>
            <span className="shrink-0 text-[#9B9B9B]">
              · {activeDocument.pageCount}{" "}
              {activeDocument.pageCount === 1 ? "page" : "pages"} indexed
            </span>
          </div>
        )}
      </div>

      {/* Right: Muted quota counter + Settings + Avatar / Sign Up pill */}
      <div className="flex items-center gap-2 shrink-0">
        <span
          className="inline-flex items-center px-2 py-1 text-[11px] sm:text-xs font-medium text-[#9B9B9B]"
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
          className={`p-2 rounded-lg transition-colors cursor-pointer ${
            hasByoKey
              ? "bg-[#2F2F2F] text-[#ECECEC]"
              : "text-[#9B9B9B] hover:text-[#ECECEC] hover:bg-[#2F2F2F]"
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
              className="w-8 h-8 rounded-full border border-white/[0.12] object-cover"
            />
          ) : (
            <div
              className="w-8 h-8 rounded-full bg-[#2F2F2F] border border-white/[0.12] text-[#ECECEC] text-xs font-semibold flex items-center justify-center"
              title={user.email || "Signed in"}
            >
              {initials}
            </div>
          )
        ) : (
          <Link
            href="/signup"
            className="rounded-full bg-[#FFFFFF] hover:bg-[#E5E5E5] px-3.5 py-1.5 text-xs font-semibold text-[#0D0D0D] transition-colors"
          >
            Sign Up
          </Link>
        )}
      </div>
    </header>
  );
}
