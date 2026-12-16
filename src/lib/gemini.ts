import {
  getModelFallbackChain,
  NOT_COVERED_PHRASE,
} from "@/lib/constants";
import type { PdfChunk } from "@/types/ravel";

export interface GeminiStreamResult {
  stream: ReadableStream<Uint8Array>;
  modelUsed: string;
}

const SYSTEM_INSTRUCTION = `You are Ravel, a strict document-grounded reading assistant.
Rules you must follow without exception:
1. Answer ONLY using the provided PDF excerpts below. Never use outside knowledge, assumptions, or facts not explicitly stated in the excerpts.
2. If the answer cannot be found in the provided excerpts, reply with exactly: "${NOT_COVERED_PHRASE}"
3. Write in clear, natural, concise prose or crisp bullet points.
4. Cite every claim inline immediately after the sentence or bullet using the exact page bracket format [Page N] (for example: "Median TTFT dropped to 290 ms [Page 1]."). Use separate [Page N] brackets when citing multiple pages (e.g. [Page 1] [Page 3]).
5. Do not invent page numbers. Only cite page numbers that appear in the provided excerpts.`;

function buildPrompt(
  question: string,
  chunks: PdfChunk[],
  history: Array<{ role: "user" | "assistant"; content: string }>
): string {
  const contextBlock = chunks
    .map((c) => `[Excerpt ${c.id} | Page ${c.page}]\n${c.text}`)
    .join("\n\n");

  const recentHistory = history
    .slice(-4)
    .map((m) => `${m.role === "user" ? "User" : "Assistant"}: ${m.content}`)
    .join("\n");

  return [
    "=== DOCUMENT EXCERPTS ===",
    contextBlock,
    recentHistory ? `\n=== RECENT CONVERSATION ===\n${recentHistory}` : "",
    `\n=== QUESTION ===\n${question}`,
  ]
    .filter(Boolean)
    .join("\n");
}

async function openGeminiStream(
  model: string,
  apiKey: string,
  prompt: string,
  signal?: AbortSignal
): Promise<Response> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:streamGenerateContent?alt=sse&key=${encodeURIComponent(apiKey)}`;

  // Gemma models reject systemInstruction on v1beta; prepend rules into user prompt for Gemma.
  const isGemma = model.toLowerCase().startsWith("gemma");

  const body = isGemma
    ? {
        contents: [
          {
            role: "user",
            parts: [{ text: `${SYSTEM_INSTRUCTION}\n\n${prompt}` }],
          },
        ],
        generationConfig: {
          temperature: 0.2,
          maxOutputTokens: 1200,
        },
      }
    : {
        systemInstruction: {
          parts: [{ text: SYSTEM_INSTRUCTION }],
        },
        contents: [
          {
            role: "user",
            parts: [{ text: prompt }],
          },
        ],
        generationConfig: {
          temperature: 0.2,
          maxOutputTokens: 1200,
        },
      };

  return fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });
}

/**
 * Calls Gemini streaming SSE endpoint with automatic model fallback on HTTP 429
 * rate-limit responses (primary -> Gemini Flash -> Gemma).
 */
export async function streamGroundedAnswer(params: {
  question: string;
  chunks: PdfChunk[];
  history: Array<{ role: "user" | "assistant"; content: string }>;
  apiKey: string;
  signal?: AbortSignal;
}): Promise<{
  response: Response;
  modelUsed: string;
}> {
  const models = getModelFallbackChain();
  const prompt = buildPrompt(params.question, params.chunks, params.history);

  let lastErrorText = "";
  let lastStatus = 500;

  for (const model of models) {
    const res = await openGeminiStream(
      model,
      params.apiKey,
      prompt,
      params.signal
    );

    if (res.ok && res.body) {
      return { response: res, modelUsed: model };
    }

    lastStatus = res.status;
    lastErrorText = await res.text().catch(() => "");

    // Automatically fall back to next model on 429 rate limits or temporary 503
    if (res.status === 429 || res.status === 503 || res.status === 404) {
      continue;
    }

    throw new Error(
      `Gemini API error (${res.status}): ${lastErrorText || res.statusText}`
    );
  }

  throw new Error(
    `All fallback models returned ${lastStatus}. ${lastErrorText || "Rate limit exceeded."}`
  );
}
