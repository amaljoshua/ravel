"use client";

import Link from "next/link";
import { KeyRound, Sparkles, X } from "lucide-react";
import { RESET_TIME_LABEL } from "@/lib/constants";

interface FloatingLimitCardProps {
  mode: "guest" | "daily-limit";
  resetLabel?: string;
  onDismiss: () => void;
  onOpenSettings: () => void;
}

export function FloatingLimitCard({
  mode,
  resetLabel,
  onDismiss,
  onOpenSettings,
}: FloatingLimitCardProps) {
  return (
    <div className="mx-auto w-full max-w-3xl px-3 sm:px-4 pb-2.5 animate-slide-up">
      <div className="relative rounded-2xl border border-white/[0.08] bg-[#2A2A2A] px-4 py-3.5 shadow-xl">
        <button
          type="button"
          onClick={onDismiss}
          className="absolute top-2.5 right-2.5 p-1.5 rounded-lg text-[#9B9B9B] hover:text-[#ECECEC] hover:bg-[#3A3A3A] transition-colors cursor-pointer"
          aria-label="Dismiss notice"
        >
          <X className="w-4 h-4" />
        </button>

        {mode === "guest" ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pr-7">
            <div className="flex items-start gap-2.5">
              <Sparkles className="w-4 h-4 text-[#ECECEC] shrink-0 mt-0.5" />
              <p className="text-xs sm:text-sm text-[#ECECEC] leading-relaxed">
                You&apos;ve used your 2 guest questions. Sign up to unlock 40
                questions/day and save your PDF chats across devices.
              </p>
            </div>
            <Link
              href="/signup"
              className="shrink-0 inline-flex items-center justify-center rounded-full bg-[#FFFFFF] hover:bg-[#E5E5E5] px-4 py-2 text-xs sm:text-sm font-semibold text-[#0D0D0D] transition-colors"
            >
              Sign Up
            </Link>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pr-7">
            <div className="flex items-start gap-2.5">
              <KeyRound className="w-4 h-4 text-[#ECECEC] shrink-0 mt-0.5" />
              <p className="text-xs sm:text-sm text-[#ECECEC] leading-relaxed">
                You&apos;ve reached 40/40 questions for today. Quota resets at{" "}
                <strong className="text-white">
                  {resetLabel || RESET_TIME_LABEL}
                </strong>
                , or paste your own free Gemini API key to continue now.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenSettings}
              className="shrink-0 inline-flex items-center justify-center rounded-full bg-[#FFFFFF] hover:bg-[#E5E5E5] px-4 py-2 text-xs sm:text-sm font-semibold text-[#0D0D0D] transition-colors cursor-pointer"
            >
              Use Own API Key
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
