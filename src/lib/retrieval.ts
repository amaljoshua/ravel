import type { Citation, PdfChunk } from "@/types/ravel";

const STOP_WORDS = new Set([
  "a", "an", "and", "are", "as", "at", "be", "by", "can", "did", "do", "does",
  "for", "from", "had", "has", "have", "how", "i", "in", "is", "it", "its",
  "me", "my", "of", "on", "or", "our", "pdf", "please", "tell", "that", "the",
  "their", "them", "there", "these", "this", "to", "us", "was", "we", "were",
  "what", "when", "where", "which", "who", "why", "will", "with", "you", "your",
]);

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((token) => token.length > 1 && !STOP_WORDS.has(token));
}

export function chunkPageText(
  pages: Array<{ page: number; text: string }>,
  chunkSize = 950,
  overlap = 150
): PdfChunk[] {
  const chunks: PdfChunk[] = [];

  for (const { page, text } of pages) {
    const cleaned = text.replace(/\s+/g, " ").trim();
    if (!cleaned) continue;

    if (cleaned.length <= chunkSize) {
      chunks.push({
        id: `p${page}-c1`,
        page,
        text: cleaned,
      });
      continue;
    }

    let start = 0;
    let index = 1;
    while (start < cleaned.length) {
      let end = Math.min(start + chunkSize, cleaned.length);
      if (end < cleaned.length) {
        const lastSpace = cleaned.lastIndexOf(" ", end);
        if (lastSpace > start + chunkSize * 0.6) {
          end = lastSpace;
        }
      }
      const slice = cleaned.slice(start, end).trim();
      if (slice) {
        chunks.push({
          id: `p${page}-c${index}`,
          page,
          text: slice,
        });
        index += 1;
      }
      if (end >= cleaned.length) break;
      start = Math.max(0, end - overlap);
    }
  }

  return chunks;
}

/**
 * Deterministic BM25 ranking that selects the top k most relevant chunks.
 * For broad overview prompts ("summarize", "quiz me"), ensures multi-page spread.
 */
export function rankChunksBM25(
  query: string,
  chunks: PdfChunk[],
  topK = 5
): PdfChunk[] {
  if (chunks.length <= topK) return chunks;

  const isBroadOverview =
    /\b(summarize|summary|overview|takeaways|quiz|outline|all pages|highlights)\b/i.test(
      query
    );

  if (isBroadOverview) {
    const step = Math.max(1, Math.floor(chunks.length / topK));
    const sampled: PdfChunk[] = [];
    for (let i = 0; i < chunks.length && sampled.length < topK; i += step) {
      sampled.push(chunks[i]);
    }
    if (sampled.length < topK) {
      for (const c of chunks) {
        if (sampled.length >= topK) break;
        if (!sampled.some((s) => s.id === c.id)) sampled.push(c);
      }
    }
    return sampled;
  }

  const queryTokens = tokenize(query);
  if (queryTokens.length === 0) {
    return chunks.slice(0, topK);
  }

  const docTokensList = chunks.map((chunk) => tokenize(chunk.text));
  const avgDocLen =
    docTokensList.reduce((acc, t) => acc + t.length, 0) /
    Math.max(1, docTokensList.length);

  const df = new Map<string, number>();
  for (const docTokens of docTokensList) {
    const seen = new Set(docTokens);
    for (const term of seen) {
      df.set(term, (df.get(term) ?? 0) + 1);
    }
  }

  const N = chunks.length;
  const k1 = 1.5;
  const b = 0.75;

  const scored = chunks.map((chunk, idx) => {
    const tokens = docTokensList[idx];
    const tfMap = new Map<string, number>();
    for (const token of tokens) {
      tfMap.set(token, (tfMap.get(token) ?? 0) + 1);
    }

    let score = 0;
    for (const qTerm of queryTokens) {
      const tf = tfMap.get(qTerm) ?? 0;
      if (tf === 0) continue;
      const docFreq = df.get(qTerm) ?? 0;
      const idf = Math.log((N - docFreq + 0.5) / (docFreq + 0.5) + 1);
      const numerator = tf * (k1 + 1);
      const denominator = tf + k1 * (1 - b + (b * tokens.length) / Math.max(1, avgDocLen));
      score += idf * (numerator / denominator);
    }

    // Small phrase / substring boost for exact numbers or proper nouns
    const lowerText = chunk.text.toLowerCase();
    for (const qTerm of queryTokens) {
      if (qTerm.length >= 4 && lowerText.includes(qTerm)) {
        score += 0.25;
      }
    }

    return { chunk, score };
  });

  scored.sort((first, second) => second.score - first.score);

  const positive = scored.filter((item) => item.score > 0).slice(0, topK);
  if (positive.length > 0) {
    return positive.map((item) => item.chunk);
  }

  return chunks.slice(0, topK);
}

/**
 * Extracts cited [Page N] references from an assistant response and maps each
 * cited page to the best matching retrieved chunk paragraph.
 */
export function buildCitationsFromAnswer(
  answerText: string,
  retrievedChunks: PdfChunk[]
): Citation[] {
  if (/that isn['’]t covered in this document/i.test(answerText)) {
    return [];
  }

  const pageNumbers = new Set<number>();
  const regex = /\[(?:Pages?|p\.?)\s*([0-9,\s–-]+)\]/gi;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(answerText)) !== null) {
    const nums = match[1].match(/\d+/g);
    if (nums) {
      for (const n of nums) {
        const parsed = Number.parseInt(n, 10);
        if (!Number.isNaN(parsed) && parsed > 0) {
          pageNumbers.add(parsed);
        }
      }
    }
  }

  // Fallback for bare "(Page 4)" references
  const parenRegex = /\(Page\s+(\d+)\)/gi;
  while ((match = parenRegex.exec(answerText)) !== null) {
    const parsed = Number.parseInt(match[1], 10);
    if (!Number.isNaN(parsed) && parsed > 0) {
      pageNumbers.add(parsed);
    }
  }

  const answerTokens = new Set(tokenize(answerText));
  const citations: Citation[] = [];

  for (const page of Array.from(pageNumbers).sort((a, b) => a - b)) {
    const pageChunks = retrievedChunks.filter((c) => c.page === page);
    if (pageChunks.length === 0) continue;

    let bestChunk = pageChunks[0];
    let bestOverlap = -1;
    for (const candidate of pageChunks) {
      const tokens = tokenize(candidate.text);
      let overlap = 0;
      for (const t of tokens) {
        if (answerTokens.has(t)) overlap += 1;
      }
      if (overlap > bestOverlap) {
        bestOverlap = overlap;
        bestChunk = candidate;
      }
    }

    citations.push({
      page,
      quote: bestChunk.text,
      chunkId: bestChunk.id,
    });
  }

  return citations;
}
