import {
  MAX_PDF_BYTES,
  MAX_PDF_PAGES,
  MIN_CHARS_PER_PAGE_THRESHOLD,
} from "@/lib/constants";
import { chunkPageText } from "@/lib/retrieval";
import type { PdfChunk } from "@/types/ravel";

export interface ParsedPdfResult {
  title: string;
  pageCount: number;
  chunks: PdfChunk[];
}

/**
 * Extracts text page-by-page entirely in the browser using pdfjs-dist.
 * Enforces the 10 MB / 100-page limits and detects scanned image-only PDFs.
 */
export async function extractPdfInBrowser(
  fileOrBuffer: File | ArrayBuffer,
  explicitTitle?: string
): Promise<ParsedPdfResult> {
  let buffer: ArrayBuffer;
  let title = explicitTitle || "Uploaded Document.pdf";

  if (fileOrBuffer instanceof File) {
    if (fileOrBuffer.size > MAX_PDF_BYTES) {
      throw new Error(
        `This PDF is ${(fileOrBuffer.size / (1024 * 1024)).toFixed(1)} MB. Please upload a file under 10 MB.`
      );
    }
    if (
      fileOrBuffer.type &&
      fileOrBuffer.type !== "application/pdf" &&
      !fileOrBuffer.name.toLowerCase().endsWith(".pdf")
    ) {
      throw new Error("Please upload a valid .pdf file.");
    }
    title = fileOrBuffer.name || title;
    buffer = await fileOrBuffer.arrayBuffer();
  } else {
    if (fileOrBuffer.byteLength > MAX_PDF_BYTES) {
      throw new Error("This PDF exceeds the 10 MB limit.");
    }
    buffer = fileOrBuffer;
  }

  const pdfjs = await import("pdfjs-dist");
  if (!pdfjs.GlobalWorkerOptions.workerSrc) {
    pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
  }

  const loadingTask = pdfjs.getDocument({
    data: new Uint8Array(buffer),
    useSystemFonts: true,
  });
  const pdf = await loadingTask.promise;

  try {
    const pageCount = pdf.numPages;
    if (pageCount > MAX_PDF_PAGES) {
      throw new Error(
        `This PDF has ${pageCount} pages. Ravel supports up to ${MAX_PDF_PAGES} pages per document.`
      );
    }

    const pages: Array<{ page: number; text: string }> = [];
    let totalChars = 0;

    for (let pageNum = 1; pageNum <= pageCount; pageNum += 1) {
      const page = await pdf.getPage(pageNum);
      const textContent = await page.getTextContent();
      const pageText = textContent.items
        .map((item) => ("str" in item ? item.str : ""))
        .join(" ")
        .replace(/\s+/g, " ")
        .trim();

      totalChars += pageText.length;
      if (pageText) {
        pages.push({ page: pageNum, text: pageText });
      }
    }

    const avgCharsPerPage = totalChars / Math.max(1, pageCount);
    if (pages.length === 0 || avgCharsPerPage < MIN_CHARS_PER_PAGE_THRESHOLD) {
      throw new Error(
        "No selectable text was found in this PDF. Ravel currently supports text-based PDFs (scanned image PDFs without an OCR text layer cannot be indexed)."
      );
    }

    const chunks = chunkPageText(pages);
    return { title, pageCount, chunks };
  } finally {
    await pdf.destroy();
  }
}
