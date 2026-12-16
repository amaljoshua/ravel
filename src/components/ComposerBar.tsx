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
    <div className="mx-auto w-full max-w-3xl px-3 sm:px-4 pb-3 sm:pb-4">
      <div className="flex items-end gap-2 rounded-2xl border border-[#1F2937] bg-[#131822] px-2.5 py-2 shadow-lg focus-within:border-[#3B82F6]/60 transition-colors">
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
          className="p-2 rounded-xl text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#1F2937]/70 transition-colors shrink-0 cursor-pointer"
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
          className="flex-1 resize-none bg-transparent py-1.5 text-sm sm:text-[15px] text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none disabled:opacity-60 max-h-36"
        />

        {isStreaming ? (
          <button
            type="button"
            onClick={onStop}
            className="p-2 rounded-xl bg-red-500/20 border border-red-500/40 text-red-300 hover:bg-red-500/30 transition-colors shrink-0 cursor-pointer"
            title="Stop generating"
            aria-label="Stop generating"
          >
            <Square className="w-4 h-4 fill-current" />
          </button>
        ) : (
          <button
            type="button"
            disabled={disabled || !value.trim()}
            onClick={onSubmit}
            className="p-2 rounded-xl bg-[#3B82F6] hover:bg-[#2563EB] disabled:opacity-40 disabled:hover:bg-[#3B82F6] text-white transition-colors shrink-0 cursor-pointer"
            title="Send question"
            aria-label="Send question"
          >
            <ArrowUp className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
}
