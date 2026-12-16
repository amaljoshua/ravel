import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import {
  isDatabaseConfigured,
  saveMessageToDocument,
  upsertUser,
} from "@/db/client";
import { verifyBearerToken } from "@/lib/firebase-admin";
import {
  generateGroundedAnswerOnce,
  streamGroundedAnswer,
} from "@/lib/gemini";
import { checkAndIncrementGuestIp, consumeUserDailyQuota } from "@/lib/quota";
import { buildCitationsFromAnswer, rankChunksBM25 } from "@/lib/retrieval";
import type { PdfChunk, UsageStatus } from "@/types/ravel";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface ChatRequestBody {
  question?: string;
  chunks?: PdfChunk[];
  history?: Array<{ role: "user" | "assistant"; content: string }>;
  documentId?: string | null;
  byoApiKey?: string | null;
}

function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  return req.headers.get("x-real-ip")?.trim() || "local-guest";
}

function formatSse(event: string, data: unknown): Uint8Array {
  const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  return new TextEncoder().encode(payload);
}

export async function POST(req: NextRequest) {
  let body: ChatRequestBody;
  try {
    body = (await req.json()) as ChatRequestBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const question = body.question?.trim();
  if (!question) {
    return NextResponse.json(
      { error: "Question is required." },
      { status: 400 }
    );
  }

  const incomingChunks = Array.isArray(body.chunks) ? body.chunks : [];
  if (incomingChunks.length === 0) {
    return NextResponse.json(
      {
        error:
          "No document excerpts were provided. Please upload or re-index the PDF.",
      },
      { status: 400 }
    );
  }

  const selectedChunks = rankChunksBM25(question, incomingChunks, 5);
  const history = Array.isArray(body.history) ? body.history : [];
  const byoApiKey = body.byoApiKey?.trim() || "";

  let authUserId: string | null = null;
  let usageAfter: UsageStatus | undefined;

  const authHeader = req.headers.get("authorization");
  if (authHeader) {
    let decoded;
    try {
      decoded = await verifyBearerToken(authHeader);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Authentication failed.";
      return NextResponse.json({ error: message }, { status: 401 });
    }

    if (!decoded) {
      return NextResponse.json(
        { error: "Invalid authentication token." },
        { status: 401 }
      );
    }
    authUserId = decoded.uid;

    try {
      if (isDatabaseConfigured()) {
        await upsertUser({
          uid: decoded.uid,
          email: decoded.email ?? null,
          displayName: decoded.name ?? null,
          photoURL: decoded.picture ?? null,
        });
      }

      if (!byoApiKey) {
        const quota = await consumeUserDailyQuota(decoded.uid);
        usageAfter = quota.usage;
        if (!quota.allowed) {
          return NextResponse.json(
            {
              error: "DAILY_LIMIT_REACHED",
              message:
                "You have reached your 40 daily questions. Quota resets at 1:30 PM IST (Midnight PT).",
              usage: quota.usage,
            },
            { status: 429 }
          );
        }
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Database quota check failed.";
      return NextResponse.json({ error: message }, { status: 503 });
    }
  } else {
    const ip = getClientIp(req);
    const guestCheck = checkAndIncrementGuestIp(ip);
    if (!guestCheck.allowed) {
      return NextResponse.json(
        {
          error: "GUEST_LIMIT_REACHED",
          message:
            "You've used your 2 guest questions. Sign up to unlock 40 questions/day and save your PDF chats across devices.",
        },
        { status: 429 }
      );
    }
  }

  const apiKey = byoApiKey || process.env.GEMINI_API_KEY?.trim() || "";
  if (!apiKey) {
    return NextResponse.json(
      {
        error: "MISSING_API_KEY",
        message:
          "GEMINI_API_KEY is not configured on the server yet. Add it to .env.local or paste your own Gemini API key in Settings.",
      },
      { status: 503 }
    );
  }

  const documentId = body.documentId?.trim() || null;
  if (authUserId && documentId && isDatabaseConfigured()) {
    await saveMessageToDocument({
      id: randomUUID(),
      documentId,
      userId: authUserId,
      role: "user",
      content: question,
    }).catch(() => {});
  }

  let geminiResponse: Response;
  let modelUsed: string;
  try {
    const res = await streamGroundedAnswer({
      question,
      chunks: selectedChunks,
      history,
      apiKey,
      signal: req.signal,
    });
    geminiResponse = res.response;
    modelUsed = res.modelUsed;
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to reach Gemini API.";
    return NextResponse.json({ error: message }, { status: 502 });
  }

  const upstreamBody = geminiResponse.body;
  if (!upstreamBody) {
    return NextResponse.json(
      { error: "Empty response stream from Gemini." },
      { status: 502 }
    );
  }

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      controller.enqueue(
        formatSse("meta", {
          model: modelUsed,
          usage: usageAfter,
        })
      );

      const reader = upstreamBody.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let fullText = "";
      let sawFinishReason = false;

      const processLines = (lines: string[]) => {
        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed.startsWith("data:")) continue;
          const jsonStr = trimmed.slice(5).trim();
          if (!jsonStr || jsonStr === "[DONE]") continue;

          try {
            const parsed = JSON.parse(jsonStr) as {
              candidates?: Array<{
                finishReason?: string;
                content?: {
                  parts?: Array<{ text?: string; thought?: boolean }>;
                };
              }>;
            };
            const candidate = parsed.candidates?.[0];
            if (candidate?.finishReason) {
              sawFinishReason = true;
            }
            const parts = candidate?.content?.parts ?? [];
            for (const part of parts) {
              if (part.text && !part.thought) {
                fullText += part.text;
                controller.enqueue(formatSse("token", { text: part.text }));
              }
            }
          } catch {
            // Ignore partial SSE keepalive chunks
          }
        }
      };

      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split(/\r?\n/);
          buffer = lines.pop() ?? "";
          processLines(lines);
        }

        // Flush any remaining decoder/buffer text at stream EOF
        buffer += decoder.decode();
        if (buffer.trim()) {
          processLines(buffer.split(/\r?\n/));
        }

        // Recover cleanly if upstream SSE closed mid-sentence without finishReason
        if (!sawFinishReason && !req.signal.aborted) {
          try {
            const recovered = await generateGroundedAnswerOnce({
              question,
              chunks: selectedChunks,
              history,
              apiKey,
              signal: req.signal,
            });
            if (recovered.text) {
              fullText = recovered.text;
              modelUsed = recovered.modelUsed;
              controller.enqueue(formatSse("replace", { text: fullText }));
            }
          } catch {
            // Keep partial fullText if recovery fails
          }
        }

        const citations = buildCitationsFromAnswer(fullText, selectedChunks);
        controller.enqueue(formatSse("citations", { citations }));

        if (authUserId && documentId && isDatabaseConfigured() && fullText.trim()) {
          await saveMessageToDocument({
            id: randomUUID(),
            documentId,
            userId: authUserId,
            role: "assistant",
            content: fullText,
            citations,
          }).catch(() => {});
        }

        controller.enqueue(
          formatSse("done", {
            fullText,
            citations,
            usage: usageAfter,
            model: modelUsed,
          })
        );
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Stream interrupted.";
        controller.enqueue(formatSse("error", { message }));
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
