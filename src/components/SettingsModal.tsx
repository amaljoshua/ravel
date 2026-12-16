"use client";

import { useState } from "react";
import { KeyRound, X } from "lucide-react";

interface SettingsModalProps {
  open: boolean;
  initialKey: string;
  onClose: () => void;
  onSave: (key: string) => void;
}

export function SettingsModal({
  open,
  initialKey,
  onClose,
  onSave,
}: SettingsModalProps) {
  const [value, setValue] = useState(initialKey);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs px-4">
      <div className="w-full max-w-md rounded-2xl border border-[#1F2937] bg-[#131822] p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-[#3B82F6]" />
            <h3 className="text-base font-semibold text-[#F8FAFC]">
              Bring Your Own Gemini API Key
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#1F2937] cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs sm:text-sm text-[#94A3B8] leading-relaxed">
          Optional: paste a free API key from{" "}
          <span className="text-[#F8FAFC]">aistudio.google.com</span> to keep
          chatting after reaching your 40/day limit. Stored locally in this
          browser only.
        </p>

        <input
          type="password"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="AIzaSy..."
          className="mt-4 w-full rounded-xl border border-[#1F2937] bg-[#0B0E14] px-3.5 py-2.5 text-sm text-[#F8FAFC] placeholder:text-[#64748B] focus:border-[#3B82F6] focus:outline-none"
        />

        <div className="mt-5 flex items-center justify-end gap-2.5">
          {initialKey && (
            <button
              type="button"
              onClick={() => {
                setValue("");
                onSave("");
                onClose();
              }}
              className="rounded-xl border border-[#1F2937] px-3.5 py-2 text-xs font-medium text-red-300 hover:bg-red-500/10 cursor-pointer"
            >
              Remove Key
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#1F2937] px-4 py-2 text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onSave(value.trim());
              onClose();
            }}
            className="rounded-xl bg-[#3B82F6] hover:bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
          >
            Save Key
          </button>
        </div>
      </div>
    </div>
  );
}
