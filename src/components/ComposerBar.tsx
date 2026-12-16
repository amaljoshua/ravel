"use client";

import { useEffect, useRef } from "react";
import { ArrowUp, Paperclip, Square } from "lucide-react";

interface ComposerBarProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onStop: () => void;
  onAttachPdf: (file: File) => void;
  isStreaming: boolean;
  disabled: boolean;
  placeholder: string;
}

export function ComposerBar({
  value,
  onChange,
  onSubmit,
  onStop,
  onAttachPdf,
  isStreaming,
  disabled,
  placeholder,
}: ComposerBarProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 144)}px`;
  }, [value]);

  return (
    <div className="mx-auto w-full max-w-3xl px-3 sm:px-4 pb-3 sm:pb-5">
      <div className="flex items-end gap-2 rounded-3xl border border-white/[0.08] bg-[#2F2F2F] px-3 py-2 shadow-xl transition-colors focus-within:border-white/[0.16]">
        <input
          ref={fileInputRef}
          type="file"
          accept="application/pdf,.pdf"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onAttachPdf(file);
            e.target.value = "";
          }}
        />

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="p-2 rounded-full text-[#9B9B9B] hover:text-[#ECECEC] hover:bg-[#3A3A3A] transition-colors shrink-0 cursor-pointer"
          title="Upload a PDF"
          aria-label="Attach PDF"
        >
          <Paperclip className="w-4 h-4" />
        </button>

        <textarea
          ref={textareaRef}
          rows={1}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              if (!isStreaming && value.trim()) {
                onSubmit();
              }
            }
          }}
          placeholder={placeholder}
          className="flex-1 resize-none bg-transparent py-1.5 text-sm sm:text-[15px] text-[#ECECEC] placeholder:text-[#9B9B9B] focus:outline-none disabled:opacity-60 max-h-36"
        />

        {isStreaming ? (
          <button
            type="button"
            onClick={onStop}
            className="w-8 h-8 rounded-full bg-[#FFFFFF] hover:bg-[#E5E5E5] text-[#0D0D0D] flex items-center justify-center transition-colors shrink-0 cursor-pointer"
            title="Stop generating"
            aria-label="Stop generating"
          >
            <Square className="w-3.5 h-3.5 fill-current" />
          </button>
        ) : (
          <button
            type="button"
            disabled={disabled || !value.trim()}
            onClick={onSubmit}
            className="w-8 h-8 rounded-full bg-[#FFFFFF] hover:bg-[#E5E5E5] disabled:bg-[#424242] disabled:text-[#212121] text-[#0D0D0D] flex items-center justify-center transition-colors shrink-0 cursor-pointer disabled:cursor-default"
            title="Send question"
            aria-label="Send question"
          >
            <ArrowUp className="w-4 h-4 stroke-[2.25]" />
          </button>
        )}
      </div>
    </div>
  );
}
