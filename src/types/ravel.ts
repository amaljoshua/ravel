export interface PdfChunk {
  id: string;
  page: number;
  text: string;
}

export interface Citation {
  page: number;
  quote: string;
  chunkId?: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  citations?: Citation[];
  createdAt: string;
}

export interface DocumentThread {
  id: string;
  title: string;
  pageCount: number;
  chunksPurged?: boolean;
  createdAt: string;
  summary?: string | null;
}

export interface ActiveDocument {
  id: string;
  title: string;
  pageCount: number;
  chunks: PdfChunk[];
  chunksPurged?: boolean;
  isSample?: boolean;
  createdAt: string;
}

export interface UsageStatus {
  limit: number;
  used: number;
  remaining: number;
  resetLabel: string;
  usageDatePt: string;
}

export interface AuthUserProfile {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
}
