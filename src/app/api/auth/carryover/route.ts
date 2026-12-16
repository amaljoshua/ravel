import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import {
  createUserDocument,
  isDatabaseConfigured,
  saveMessageToDocument,
  upsertUser,
} from "@/db/client";
import { verifyBearerToken } from "@/lib/firebase-admin";
import { getUserDailyUsage } from "@/lib/quota";
import type { ChatMessage, PdfChunk } from "@/types/ravel";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const decoded = await verifyBearerToken(req.headers.get("authorization"));
    if (!decoded) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await req.json()) as {
      title?: string;
      pageCount?: number;
      chunks?: PdfChunk[];
      messages?: ChatMessage[];
    };

    const title = body.title?.trim();
    const pageCount = Number(body.pageCount ?? 0);
    const chunks = Array.isArray(body.chunks) ? body.chunks : [];
    const messages = Array.isArray(body.messages) ? body.messages : [];

    if (!title || pageCount <= 0 || chunks.length === 0) {
      return NextResponse.json(
        { error: "No guest document to carry over." },
        { status: 400 }
      );
    }

    if (!isDatabaseConfigured()) {
      const usage = await getUserDailyUsage(decoded.uid);
      return NextResponse.json({
        document: {
          id: randomUUID(),
          title,
          pageCount,
          chunks,
          createdAt: new Date().toISOString(),
        },
        messages,
        usage,
        databaseConfigured: false,
      });
    }

    await upsertUser({
      uid: decoded.uid,
      email: decoded.email ?? null,
      displayName: decoded.name ?? null,
      photoURL: decoded.picture ?? null,
    });

    const docId = randomUUID();
    const document = await createUserDocument({
      id: docId,
      userId: decoded.uid,
      title,
      pageCount,
      chunks,
    });

    for (const msg of messages) {
      await saveMessageToDocument({
        id: randomUUID(),
        documentId: docId,
        userId: decoded.uid,
        role: msg.role,
        content: msg.content,
        citations: msg.citations,
      });
    }

    const usage = await getUserDailyUsage(decoded.uid);
    return NextResponse.json({
      document: { ...document, chunks },
      messages,
      usage,
      databaseConfigured: true,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to carry over guest chat.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
