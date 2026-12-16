import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import {
  createUserDocument,
  isDatabaseConfigured,
  listUserDocuments,
  upsertUser,
} from "@/db/client";
import { verifyBearerToken } from "@/lib/firebase-admin";
import { getUserDailyUsage } from "@/lib/quota";
import type { PdfChunk } from "@/types/ravel";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const decoded = await verifyBearerToken(req.headers.get("authorization"));
    if (!decoded) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!isDatabaseConfigured()) {
      const usage = await getUserDailyUsage(decoded.uid);
      return NextResponse.json({
        documents: [],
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

    const [documents, usage] = await Promise.all([
      listUserDocuments(decoded.uid),
      getUserDailyUsage(decoded.uid),
    ]);

    return NextResponse.json({
      documents,
      usage,
      databaseConfigured: true,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to list documents.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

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
    };

    const title = body.title?.trim();
    const pageCount = Number(body.pageCount ?? 0);
    const chunks = Array.isArray(body.chunks) ? body.chunks : [];

    if (!title || pageCount <= 0 || chunks.length === 0) {
      return NextResponse.json(
        { error: "title, pageCount, and chunks are required." },
        { status: 400 }
      );
    }

    if (!isDatabaseConfigured()) {
      return NextResponse.json({
        document: {
          id: randomUUID(),
          title,
          pageCount,
          chunksPurged: false,
          createdAt: new Date().toISOString(),
        },
        databaseConfigured: false,
      });
    }

    await upsertUser({
      uid: decoded.uid,
      email: decoded.email ?? null,
      displayName: decoded.name ?? null,
      photoURL: decoded.picture ?? null,
    });

    const document = await createUserDocument({
      id: randomUUID(),
      userId: decoded.uid,
      title,
      pageCount,
      chunks,
    });

    return NextResponse.json({ document, databaseConfigured: true });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to save document.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
