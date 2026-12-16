import dns from "node:dns";
import net from "node:net";
import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

dns.setDefaultResultOrder("ipv4first");
net.setDefaultAutoSelectFamily(false);

import type {
  AuthUserProfile,
  ChatMessage,
  Citation,
  DocumentThread,
  PdfChunk,
} from "@/types/ravel";

let sqlClient: NeonQueryFunction<false, false> | null = null;
let schemaPromise: Promise<void> | null = null;

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}

export function getSql(): NeonQueryFunction<false, false> {
  if (sqlClient) return sqlClient;
  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    throw new Error(
      "DATABASE_URL is not configured. Add your Neon PostgreSQL connection string to .env.local."
    );
  }
  sqlClient = neon(url);
  return sqlClient;
}

export async function ensureSchema(): Promise<void> {
  if (!isDatabaseConfigured()) return;
  if (schemaPromise) return schemaPromise;

  schemaPromise = (async () => {
    const sql = getSql();
    await sql`
      CREATE TABLE IF NOT EXISTS users (
        firebase_uid TEXT PRIMARY KEY,
        email TEXT,
        display_name TEXT,
        photo_url TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;
    await sql`
      CREATE TABLE IF NOT EXISTS documents (
        id UUID PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(firebase_uid) ON DELETE CASCADE,
        title TEXT NOT NULL,
        page_count INTEGER NOT NULL,
        chunks_json JSONB,
        chunks_purged_at TIMESTAMPTZ,
        summary TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;
    await sql`
      CREATE INDEX IF NOT EXISTS idx_documents_user_created
      ON documents (user_id, created_at DESC)
    `;
    await sql`
      CREATE TABLE IF NOT EXISTS messages (
        id UUID PRIMARY KEY,
        document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
        role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
        content TEXT NOT NULL,
        citations_json JSONB,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;
    await sql`
      CREATE INDEX IF NOT EXISTS idx_messages_document_created
      ON messages (document_id, created_at ASC)
    `;
    await sql`
      CREATE TABLE IF NOT EXISTS daily_usage (
        user_id TEXT NOT NULL REFERENCES users(firebase_uid) ON DELETE CASCADE,
        usage_date_pt DATE NOT NULL,
        question_count INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (user_id, usage_date_pt)
      )
    `;
  })().catch((err) => {
    schemaPromise = null;
    throw err;
  });

  return schemaPromise;
}

/**
 * Deletes extracted PDF text chunks older than 30 days while keeping
 * document titles, summaries, and chat message history intact.
 */
export async function purgeExpiredDocumentChunks(): Promise<void> {
  await ensureSchema();
  const sql = getSql();
  await sql`
    UPDATE documents
    SET chunks_json = NULL,
        chunks_purged_at = NOW()
    WHERE chunks_json IS NOT NULL
      AND created_at < NOW() - INTERVAL '30 days'
  `;
}

export async function upsertUser(user: AuthUserProfile): Promise<void> {
  await ensureSchema();
  const sql = getSql();
  await sql`
    INSERT INTO users (firebase_uid, email, display_name, photo_url)
    VALUES (${user.uid}, ${user.email}, ${user.displayName}, ${user.photoURL})
    ON CONFLICT (firebase_uid) DO UPDATE SET
      email = COALESCE(EXCLUDED.email, users.email),
      display_name = COALESCE(EXCLUDED.display_name, users.display_name),
      photo_url = COALESCE(EXCLUDED.photo_url, users.photo_url)
  `;
}

export async function listUserDocuments(
  userId: string
): Promise<DocumentThread[]> {
  await purgeExpiredDocumentChunks();
  const sql = getSql();
  const rows = await sql`
    SELECT id, title, page_count, chunks_purged_at, summary, created_at
    FROM documents
    WHERE user_id = ${userId}
    ORDER BY created_at DESC
    LIMIT 50
  `;

  return rows.map((row) => ({
    id: String(row.id),
    title: String(row.title),
    pageCount: Number(row.page_count),
    chunksPurged: Boolean(row.chunks_purged_at),
    summary: row.summary ? String(row.summary) : null,
    createdAt: new Date(String(row.created_at)).toISOString(),
  }));
}

export async function createUserDocument(params: {
  id: string;
  userId: string;
  title: string;
  pageCount: number;
  chunks: PdfChunk[];
  summary?: string | null;
}): Promise<DocumentThread> {
  await ensureSchema();
  const sql = getSql();
  const chunksJson = JSON.stringify(params.chunks);

  const rows = await sql`
    INSERT INTO documents (id, user_id, title, page_count, chunks_json, summary)
    VALUES (
      ${params.id}::uuid,
      ${params.userId},
      ${params.title},
      ${params.pageCount},
      ${chunksJson}::jsonb,
      ${params.summary ?? null}
    )
    RETURNING id, title, page_count, chunks_purged_at, summary, created_at
  `;

  const row = rows[0];
  return {
    id: String(row.id),
    title: String(row.title),
    pageCount: Number(row.page_count),
    chunksPurged: Boolean(row.chunks_purged_at),
    summary: row.summary ? String(row.summary) : null,
    createdAt: new Date(String(row.created_at)).toISOString(),
  };
}

export async function getUserDocumentWithMessages(
  userId: string,
  documentId: string
): Promise<{
  document: DocumentThread & { chunks: PdfChunk[] };
  messages: ChatMessage[];
} | null> {
  await purgeExpiredDocumentChunks();
  const sql = getSql();

  const docRows = await sql`
    SELECT id, title, page_count, chunks_json, chunks_purged_at, summary, created_at
    FROM documents
    WHERE id = ${documentId}::uuid AND user_id = ${userId}
    LIMIT 1
  `;
  if (docRows.length === 0) return null;

  const docRow = docRows[0];
  const msgRows = await sql`
    SELECT id, role, content, citations_json, created_at
    FROM messages
    WHERE document_id = ${documentId}::uuid
    ORDER BY created_at ASC
  `;

  const parsedChunks = Array.isArray(docRow.chunks_json)
    ? (docRow.chunks_json as PdfChunk[])
    : [];

  return {
    document: {
      id: String(docRow.id),
      title: String(docRow.title),
      pageCount: Number(docRow.page_count),
      chunks: parsedChunks,
      chunksPurged: Boolean(docRow.chunks_purged_at),
      summary: docRow.summary ? String(docRow.summary) : null,
      createdAt: new Date(String(docRow.created_at)).toISOString(),
    },
    messages: msgRows.map((m) => ({
      id: String(m.id),
      role: m.role === "user" ? "user" : "assistant",
      content: String(m.content),
      citations: Array.isArray(m.citations_json)
        ? (m.citations_json as Citation[])
        : undefined,
      createdAt: new Date(String(m.created_at)).toISOString(),
    })),
  };
}

export async function deleteUserDocument(
  userId: string,
  documentId: string
): Promise<boolean> {
  await ensureSchema();
  const sql = getSql();
  const rows = await sql`
    DELETE FROM documents
    WHERE id = ${documentId}::uuid AND user_id = ${userId}
    RETURNING id
  `;
  return rows.length > 0;
}

export async function saveMessageToDocument(params: {
  id: string;
  documentId: string;
  userId: string;
  role: "user" | "assistant";
  content: string;
  citations?: Citation[];
}): Promise<void> {
  await ensureSchema();
  const sql = getSql();
  const citationsJson = params.citations
    ? JSON.stringify(params.citations)
    : null;

  await sql`
    INSERT INTO messages (id, document_id, role, content, citations_json)
    SELECT ${params.id}::uuid, d.id, ${params.role}, ${params.content}, ${citationsJson}::jsonb
    FROM documents d
    WHERE d.id = ${params.documentId}::uuid AND d.user_id = ${params.userId}
  `;

  if (params.role === "assistant" && params.content) {
    const summarySnippet = params.content.slice(0, 220);
    await sql`
      UPDATE documents
      SET summary = COALESCE(summary, ${summarySnippet})
      WHERE id = ${params.documentId}::uuid AND user_id = ${params.userId}
    `;
  }
}
