"use client";

import { useRef, useState } from "react";
import { AlertCircle, FileUp, Loader2, Sparkles } from "lucide-react";

interface EmptyPdfStateProps {
  isIndexing: boolean;
  error: string | null;
  onSelectFile: (file: File) => void;
  onLoadSample: () => void;
}

export function EmptyPdfState({
  isIndexing,
  error,
  onSelectFile,
  onLoadSample,
}: EmptyPdfStateProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  return (
    <div className="flex-1 flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-xl space-y-4">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            const dropped = e.dataTransfer.files?.[0];
            if (dropped) onSelectFile(dropped);
          }}
          className={`rounded-2xl border-2 border-dashed p-6 sm:p-8 text-center transition-colors ${
            isDragging
              ? "border-[#3B82F6] bg-[#3B82F6]/10"
              : "border-[#1F2937] bg-[#131822] hover:border-[#334155]"
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            accept="application/pdf,.pdf"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onSelectFile(file);
              e.target.value = "";
            }}
          />

          <div className="mx-auto w-12 h-12 rounded-2xl bg-[#3B82F6]/15 border border-[#3B82F6]/30 flex items-center justify-center mb-4">
            {isIndexing ? (
              <Loader2 className="w-6 h-6 text-[#3B82F6] animate-spin" />
            ) : (
              <FileUp className="w-6 h-6 text-[#3B82F6]" />
            )}
          </div>

          <h2 className="text-lg sm:text-xl font-semibold text-[#F8FAFC]">
            {isIndexing ? "Indexing PDF pages..." : "Drop a PDF to start reading"}
          </h2>
          <p className="mt-2 text-sm text-[#94A3B8] max-w-md mx-auto">
            Text-based PDFs up to <strong className="text-[#F8FAFC]">10 MB</strong> and{" "}
            <strong className="text-[#F8FAFC]">100 pages</strong>. Pages are
            parsed locally in your browser.
          </p>

          <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              type="button"
              disabled={isIndexing}
              onClick={() => inputRef.current?.click()}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-[#3B82F6] hover:bg-[#2563EB] disabled:opacity-60 px-5 py-2.5 text-sm font-semibold text-white transition-colors cursor-pointer"
            >
              <FileUp className="w-4 h-4" />
              Upload PDF
            </button>

            <button
              type="button"
              disabled={isIndexing}
              onClick={onLoadSample}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-[#1F2937] bg-[#0B0E14]/80 hover:bg-[#171E2B] hover:border-[#334155] disabled:opacity-60 px-5 py-2.5 text-sm font-medium text-[#F8FAFC] transition-colors cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-[#3B82F6]" />
              Try with a Sample PDF
            </button>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200"
          >
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}
      </div>
    </div>
  );
}
