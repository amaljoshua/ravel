"use client";

import Link from "next/link";
import { ArrowRight, BookOpenCheck, FileText, Sparkles } from "lucide-react";
import { RavelLogo } from "@/components/RavelLogo";

interface WelcomeScreenProps {
  onContinueAsGuest: () => void;
}

export function WelcomeScreen({ onContinueAsGuest }: WelcomeScreenProps) {
  return (
    <div className="min-h-dvh bg-[#212121] text-[#ECECEC] flex flex-col">
      <header className="w-full border-b border-white/[0.08] bg-[#212121]">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 h-14 flex items-center justify-between">
          <RavelLogo />
          <Link
            href="/signup"
            className="rounded-full bg-[#FFFFFF] hover:bg-[#E5E5E5] px-3.5 py-1.5 text-xs font-semibold text-[#0D0D0D] transition-colors"
          >
            Sign Up
          </Link>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-lg rounded-3xl border border-white/[0.08] bg-[#2A2A2A] p-6 sm:p-8 shadow-2xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-[#2F2F2F] px-3 py-1 text-xs font-medium text-[#ECECEC] mb-5">
            <Sparkles className="w-3.5 h-3.5 text-[#ECECEC]" />
            Document-Grounded Reading Assistant
          </div>

          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#ECECEC] leading-tight">
            Ask any PDF. Verify every answer with page citations.
          </h1>

          <p className="mt-3 text-sm sm:text-[15px] leading-relaxed text-[#9B9B9B]">
            Upload a document or try our built-in brief. Ravel answers strictly
            from the text inside your PDF and links every claim back to its
            exact page and paragraph.
          </p>

          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-[#9B9B9B]">
            <div className="flex items-start gap-2.5 rounded-2xl border border-white/[0.08] bg-[#212121] p-3.5">
              <BookOpenCheck className="w-4 h-4 text-[#ECECEC] shrink-0 mt-0.5" />
              <span>
                <strong className="block text-[#ECECEC] font-medium">
                  Zero hallucination policy
                </strong>
                Refuses answers missing from your document.
              </span>
            </div>
            <div className="flex items-start gap-2.5 rounded-2xl border border-white/[0.08] bg-[#212121] p-3.5">
              <FileText className="w-4 h-4 text-[#ECECEC] shrink-0 mt-0.5" />
              <span>
                <strong className="block text-[#ECECEC] font-medium">
                  Private &amp; lightweight
                </strong>
                PDFs are parsed in your browser—never stored as raw binaries.
              </span>
            </div>
          </div>

          <div className="mt-7 flex flex-col gap-3">
            <Link
              href="/signup"
              className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#FFFFFF] hover:bg-[#E5E5E5] px-5 py-3 text-sm font-semibold text-[#0D0D0D] transition-colors"
            >
              Sign Up
              <ArrowRight className="w-4 h-4" />
            </Link>

            <button
              type="button"
              onClick={onContinueAsGuest}
              className="w-full rounded-full border border-white/[0.08] bg-[#2F2F2F] hover:bg-[#3A3A3A] px-5 py-3 text-center transition-colors cursor-pointer"
            >
              <span className="block text-sm font-medium text-[#ECECEC]">
                Continue as Guest
              </span>
              <span className="block text-xs text-[#9B9B9B] mt-0.5">
                2 free questions, no account needed
              </span>
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
