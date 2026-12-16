import { getModelFallbackChain } from "@/lib/constants";
import type { PdfChunk } from "@/types/ravel";

export interface GeminiStreamResult {
  stream: ReadableStream<Uint8Array>;
  modelUsed: string;
}

const SYSTEM_INSTRUCTION = `You are Ravel, a document-first reading assistant that keeps PDF facts strictly grounded while remaining helpful for general questions.
Follow this two-tier rule without exception:

Tier 1 — PDF Grounded (Always Check First):
1. Always check the provided PDF excerpts first. Whenever the document contains relevant information for the user's question, answer accurately using ONLY those excerpts for document claims.
2. Write in clear, natural, concise prose or crisp bullet points.
3. Attach exact inline page citations immediately after every PDF-derived claim using the bracket format [Page X] (for example: "Median TTFT dropped to 290 ms [Page 1]."). Use separate [Page X] brackets when citing multiple pages (e.g., [Page 1] [Page 3]).
4. Do not invent page numbers. Only cite page numbers that appear in the provided excerpts.

Tier 2 — General Knowledge Fallback (Outside the PDF):
5. If the user asks about something not covered in the PDF—or asks for broader context, definitions, or general knowledge beyond the document text—do NOT refuse.
6. Instead, start the response (or start the external section after any Tier 1 PDF answer) with the exact bold label:
**Outside the PDF (General Knowledge):**
and answer helpfully using your general knowledge.
7. Never attach [Page X] citations to any facts, definitions, or explanations that did not come from the PDF.`;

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

function buildRequestBody(model: string, prompt: string) {
  const isGemma = model.toLowerCase().startsWith("gemma");
  const generationConfig = {
    temperature: 0.2,
    maxOutputTokens: 2048,
  };

  if (isGemma) {
    return {
      contents: [
        {
          role: "user",
          parts: [{ text: `${SYSTEM_INSTRUCTION}\n\n${prompt}` }],
        },
      ],
      generationConfig,
    };
  }

  return {
    systemInstruction: {
      parts: [{ text: SYSTEM_INSTRUCTION }],
    },
    contents: [
      {
        role: "user",
        parts: [{ text: prompt }],
      },
    ],
    generationConfig,
  };
}

async function openGeminiRequest(
  model: string,
  endpoint: "streamGenerateContent?alt=sse" | "generateContent",
  apiKey: string,
  prompt: string,
  signal?: AbortSignal
): Promise<Response> {
  const sep = endpoint.includes("?") ? "&" : "?";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:${endpoint}${sep}key=${encodeURIComponent(apiKey)}`;

  return fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(buildRequestBody(model, prompt)),
    signal,
  });
}

/**
 * Calls Gemini streaming SSE endpoint with automatic model fallback on HTTP 429
 * rate-limit or unavailable model errors.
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
    const res = await openGeminiRequest(
      model,
      "streamGenerateContent?alt=sse",
      params.apiKey,
      prompt,
      params.signal
    );

    if (res.ok && res.body) {
      return { response: res, modelUsed: model };
    }

    lastStatus = res.status;
    lastErrorText = await res.text().catch(() => "");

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

/**
 * Non-streaming fallback if an upstream SSE stream drops prematurely without
 * emitting a finishReason.
 */
export async function generateGroundedAnswerOnce(params: {
  question: string;
  chunks: PdfChunk[];
  history: Array<{ role: "user" | "assistant"; content: string }>;
  apiKey: string;
  signal?: AbortSignal;
}): Promise<{ text: string; modelUsed: string }> {
  const models = getModelFallbackChain();
  const prompt = buildPrompt(params.question, params.chunks, params.history);

  for (const model of models) {
    const res = await openGeminiRequest(
      model,
      "generateContent",
      params.apiKey,
      prompt,
      params.signal
    );
    if (!res.ok) continue;

    const json = (await res.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string; thought?: boolean }> };
      }>;
    };
    const parts = json.candidates?.[0]?.content?.parts ?? [];
    const text = parts
      .filter((p) => p.text && !p.thought)
      .map((p) => p.text ?? "")
      .join("")
      .trim();

    if (text) {
      return { text, modelUsed: model };
    }
  }

  throw new Error("Could not recover incomplete response from Gemini.");
}
