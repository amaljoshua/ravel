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
      <div className="relative rounded-2xl border border-[#3B82F6]/40 bg-[#131822]/98 backdrop-blur px-4 py-3.5 shadow-xl">
        <button
          type="button"
          onClick={onDismiss}
          className="absolute top-2.5 right-2.5 p-1.5 rounded-lg text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#1F2937] transition-colors cursor-pointer"
          aria-label="Dismiss notice"
        >
          <X className="w-4 h-4" />
        </button>

        {mode === "guest" ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pr-7">
            <div className="flex items-start gap-2.5">
              <Sparkles className="w-4 h-4 text-[#3B82F6] shrink-0 mt-0.5" />
              <p className="text-xs sm:text-sm text-[#F8FAFC] leading-relaxed">
                You&apos;ve used your 2 guest questions. Sign up to unlock 40
                questions/day and save your PDF chats across devices.
              </p>
            </div>
            <Link
              href="/signup"
              className="shrink-0 inline-flex items-center justify-center rounded-xl bg-[#3B82F6] hover:bg-[#2563EB] px-4 py-2 text-xs sm:text-sm font-semibold text-white transition-colors"
            >
              Sign Up
            </Link>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pr-7">
            <div className="flex items-start gap-2.5">
              <KeyRound className="w-4 h-4 text-[#3B82F6] shrink-0 mt-0.5" />
              <p className="text-xs sm:text-sm text-[#F8FAFC] leading-relaxed">
                You&apos;ve reached 40/40 questions for today. Quota resets at{" "}
                <strong className="text-[#60A5FA]">
                  {resetLabel || RESET_TIME_LABEL}
                </strong>
                , or paste your own free Gemini API key to continue now.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenSettings}
              className="shrink-0 inline-flex items-center justify-center rounded-xl bg-[#3B82F6] hover:bg-[#2563EB] px-4 py-2 text-xs sm:text-sm font-semibold text-white transition-colors cursor-pointer"
            >
              Use Own API Key
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
