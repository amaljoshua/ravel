"use client";

import Link from "next/link";
import { ArrowRight, BookOpenCheck, FileText, Sparkles } from "lucide-react";
import { RavelLogo } from "@/components/RavelLogo";

interface WelcomeScreenProps {
  onContinueAsGuest: () => void;
}

export function WelcomeScreen({ onContinueAsGuest }: WelcomeScreenProps) {
  return (
    <div className="min-h-dvh bg-[#0B0E14] text-[#F8FAFC] flex flex-col">
      <header className="w-full border-b border-[#1F2937] bg-[#0B0E14]/90 backdrop-blur">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 h-14 flex items-center justify-between">
          <RavelLogo />
          <Link
            href="/signup"
            className="text-sm font-medium text-[#94A3B8] hover:text-[#F8FAFC] transition-colors"
          >
            Sign Up
          </Link>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-lg rounded-2xl border border-[#1F2937] bg-[#131822] p-6 sm:p-8 shadow-2xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#3B82F6]/30 bg-[#3B82F6]/10 px-3 py-1 text-xs font-medium text-[#60A5FA] mb-5">
            <Sparkles className="w-3.5 h-3.5" />
            Document-Grounded Reading Assistant
          </div>

          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#F8FAFC] leading-tight">
            Ask any PDF. Verify every answer with page citations.
          </h1>

          <p className="mt-3 text-sm sm:text-[15px] leading-relaxed text-[#94A3B8]">
            Upload a document or try our built-in brief. Ravel answers strictly
            from the text inside your PDF and links every claim back to its
            exact page and paragraph.
          </p>

          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-[#94A3B8]">
            <div className="flex items-start gap-2.5 rounded-xl border border-[#1F2937] bg-[#0B0E14]/60 p-3">
              <BookOpenCheck className="w-4 h-4 text-[#3B82F6] shrink-0 mt-0.5" />
              <span>
                <strong className="block text-[#F8FAFC] font-medium">
                  Zero hallucination policy
                </strong>
                Refuses answers missing from your document.
              </span>
            </div>
            <div className="flex items-start gap-2.5 rounded-xl border border-[#1F2937] bg-[#0B0E14]/60 p-3">
              <FileText className="w-4 h-4 text-[#3B82F6] shrink-0 mt-0.5" />
              <span>
                <strong className="block text-[#F8FAFC] font-medium">
                  Private &amp; lightweight
                </strong>
                PDFs are parsed in your browser—never stored as raw binaries.
              </span>
            </div>
          </div>

          <div className="mt-7 flex flex-col gap-3">
            <Link
              href="/signup"
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#3B82F6] hover:bg-[#2563EB] px-5 py-3 text-sm font-semibold text-white transition-colors"
            >
              Sign Up
              <ArrowRight className="w-4 h-4" />
            </Link>

            <button
              type="button"
              onClick={onContinueAsGuest}
              className="w-full rounded-xl border border-[#1F2937] bg-[#0B0E14]/80 hover:bg-[#171E2B] hover:border-[#334155] px-5 py-3 text-center transition-colors cursor-pointer"
            >
              <span className="block text-sm font-medium text-[#F8FAFC]">
                Continue as Guest
              </span>
              <span className="block text-xs text-[#94A3B8] mt-0.5">
                2 free questions, no account needed
              </span>
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
