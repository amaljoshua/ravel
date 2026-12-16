# Ravel — Talk-to-PDF Web Application

Ravel is a mobile-responsive **Talk-to-PDF** application built with **Next.js (App Router, TypeScript, Tailwind CSS)**, **pdfjs-dist**, **Google Gemini API**, **Firebase Authentication**, and **Neon PostgreSQL**.

## Key Features

- **Browser-Side PDF Indexing:** Extracts selectable text page-by-page using `pdfjs-dist` (up to 10 MB / 100 pages) with scanned-PDF detection. Raw PDF binaries are never stored in the database.
- **Built-In Sample PDF:** Includes a 5-page *AI & Modern Web Systems Brief* (`public/sample-ai-web-systems.pdf`) for instant testing via **Try with a Sample PDF**.
- **Strict Grounding & Clickable Citations:** Hybrid BM25 chunk retrieval selects top relevant passages and streams grounded answers via Server-Sent Events (SSE), linking `[Page N]` source pills to expandable source quotes.
- **Guest Sandbox & Dedicated `/signup`:** Guests get 2 free questions with a non-blocking floating sign-up card docked above the composer bar. Signing in via Google on `/signup` carries over active guest chunks and Q&A history into Neon PostgreSQL.
- **40/Day Quota & 429 Model Fallback:** Tracks daily usage per verified Firebase UID (resetting at Midnight PT / ~1:30 PM IST), automatically falls back across Gemini Flash-Lite → Gemini Flash → Gemma on HTTP 429, and supports an optional user-supplied Gemini API key.

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and fill in your credentials:
   ```bash
   cp .env.example .env.local
   ```
3. Run the development server:
   ```bash
   npm run dev
   ```

## Database Schema

Tables are bootstrapped automatically on first authenticated database request, or you can apply [`src/db/schema.sql`](src/db/schema.sql) directly in your Neon SQL Editor. Extracted `chunks_json` older than 30 days is automatically purged while preserving conversation titles and message history.
