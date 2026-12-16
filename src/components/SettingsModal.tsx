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
      <div className="w-full max-w-md rounded-3xl border border-white/[0.08] bg-[#2A2A2A] p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-[#ECECEC]" />
            <h3 className="text-base font-semibold text-[#ECECEC]">
              Bring Your Own Gemini API Key
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#9B9B9B] hover:text-[#ECECEC] hover:bg-[#3A3A3A] cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs sm:text-sm text-[#9B9B9B] leading-relaxed">
          Optional: paste a free API key from{" "}
          <span className="text-[#ECECEC]">aistudio.google.com</span> to keep
          chatting after reaching your 40/day limit. Stored locally in this
          browser only.
        </p>

        <input
          type="password"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="AIzaSy..."
          className="mt-4 w-full rounded-2xl border border-white/[0.08] bg-[#212121] px-3.5 py-2.5 text-sm text-[#ECECEC] placeholder:text-[#9B9B9B] focus:border-white/30 focus:outline-none"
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
              className="rounded-full border border-white/[0.08] bg-[#2F2F2F] hover:bg-[#3A3A3A] px-3.5 py-2 text-xs font-medium text-red-300 cursor-pointer"
            >
              Remove Key
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-white/[0.08] bg-[#2F2F2F] hover:bg-[#3A3A3A] px-4 py-2 text-xs font-medium text-[#ECECEC] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onSave(value.trim());
              onClose();
            }}
            className="rounded-full bg-[#FFFFFF] hover:bg-[#E5E5E5] px-4 py-2 text-xs font-semibold text-[#0D0D0D] cursor-pointer"
          >
            Save Key
          </button>
        </div>
      </div>
    </div>
  );
}
