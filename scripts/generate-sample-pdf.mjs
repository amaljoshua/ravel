import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import fs from "node:fs";
import path from "node:path";

async function main() {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle("AI & Modern Web Systems Brief");
  pdfDoc.setAuthor("Ravel Editorial Research");

  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const pageWidth = 612;
  const pageHeight = 792;
  const margin = 56;
  const contentWidth = pageWidth - margin * 2;

  const palette = {
    ink: rgb(0.08, 0.11, 0.17),
    muted: rgb(0.36, 0.42, 0.51),
    accent: rgb(0.14, 0.39, 0.92),
    rule: rgb(0.84, 0.87, 0.92),
    headerBg: rgb(0.94, 0.96, 0.99),
  };

  function wrapLines(text, font, size, maxWidth) {
    const words = text.split(/\s+/);
    const lines = [];
    let current = "";
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
    return lines;
  }

  function createPage(pageNumber, totalPages, sectionTag) {
    const page = pdfDoc.addPage([pageWidth, pageHeight]);
    page.drawText("AI & MODERN WEB SYSTEMS BRIEF", {
      x: margin,
      y: pageHeight - 36,
      size: 8.5,
      font: fontBold,
      color: palette.accent,
    });
    page.drawText(sectionTag, {
      x: pageWidth - margin - fontRegular.widthOfTextAtSize(sectionTag, 8.5),
      y: pageHeight - 36,
      size: 8.5,
      font: fontRegular,
      color: palette.muted,
    });
    page.drawLine({
      start: { x: margin, y: pageHeight - 44 },
      end: { x: pageWidth - margin, y: pageHeight - 44 },
      thickness: 0.75,
      color: palette.rule,
    });

    const footer = `Page ${pageNumber} of ${totalPages}  |  Ravel Sample Document (2026 Edition)`;
    page.drawLine({
      start: { x: margin, y: 46 },
      end: { x: pageWidth - margin, y: 46 },
      thickness: 0.75,
      color: palette.rule,
    });
    page.drawText(footer, {
      x: margin,
      y: 30,
      size: 8.5,
      font: fontRegular,
      color: palette.muted,
    });

    return {
      page,
      cursor: { y: pageHeight - 76 },
      drawHeading(text, size = 15) {
        this.cursor.y -= 6;
        page.drawText(text, {
          x: margin,
          y: this.cursor.y,
          size,
          font: fontBold,
          color: palette.ink,
        });
        this.cursor.y -= size + 8;
      },
      drawParagraph(text, size = 10.5, lineHeight = 15.5) {
        const lines = wrapLines(text, fontRegular, size, contentWidth);
        for (const line of lines) {
          page.drawText(line, {
            x: margin,
            y: this.cursor.y,
            size,
            font: fontRegular,
            color: palette.ink,
          });
          this.cursor.y -= lineHeight;
        }
        this.cursor.y -= 8;
      },
      drawBullet(label, body, size = 10.2, lineHeight = 15) {
        const bulletText = `• ${label}: ${body}`;
        const lines = wrapLines(bulletText, fontRegular, size, contentWidth - 10);
        lines.forEach((line, idx) => {
          page.drawText(line, {
            x: margin + (idx === 0 ? 4 : 14),
            y: this.cursor.y,
            size,
            font: idx === 0 ? fontRegular : fontRegular,
            color: palette.ink,
          });
          this.cursor.y -= lineHeight;
        });
        this.cursor.y -= 4;
      },
    };
  }

  // Page 1
  const p1 = createPage(1, 5, "Executive Overview");
  p1.page.drawText("AI & Modern Web Systems Brief", {
    x: margin,
    y: p1.cursor.y,
    size: 22,
    font: fontBold,
    color: palette.ink,
  });
  p1.cursor.y -= 26;
  p1.page.drawText("Architecture Patterns, Latency Benchmarks, and Cost Economics (2024–2026)", {
    x: margin,
    y: p1.cursor.y,
    size: 11.5,
    font: fontRegular,
    color: palette.accent,
  });
  p1.cursor.y -= 28;

  p1.drawHeading("1. Executive Summary");
  p1.drawParagraph(
    "Modern AI-native web applications combine edge-rendered React Server Components with lightweight retrieval pipelines and serverless PostgreSQL. Between Q1 2024 and Q4 2026, median time-to-first-token (TTFT) for flash-tier reasoning models fell from 1,180 ms to 290 ms while per-million input token pricing dropped by 78%."
  );
  p1.drawParagraph(
    "Rather than indexing entire multi-megabyte documents into vector clusters for single-session reading, browser-first architectures increasingly extract text client-side and rank top relevant page chunks via BM25 before calling a grounded streaming endpoint. This eliminates binary blob storage and cuts infrastructure overhead by up to 64%."
  );

  p1.drawHeading("2. Core System Principles");
  p1.drawBullet(
    "Serverless Compute & Zero Idle Pause",
    "Serverless Postgres platforms such as Neon separate compute from storage, allowing databases to resume from cold state in under 350 ms without locking after multi-week inactivity."
  );
  p1.drawBullet(
    "Strict Retrieval Grounding",
    "Ground-truth systems restrict model context to verified page excerpts and instruct models to refuse unsupported claims rather than extrapolate from parametric memory."
  );
  p1.drawBullet(
    "Streaming UX & Citation Traceability",
    "Server-Sent Events (SSE) keep perceived latency low while inline page tags connect every synthesized claim back to an inspectable source paragraph."
  );

  // Page 2
  const p2 = createPage(2, 5, "Retrieval & Document Pipelines");
  p2.drawHeading("3. Client-Side Parsing vs. Server Ingestion");
  p2.drawParagraph(
    "Traditional document QA pipelines upload raw PDF binaries (often 5–25 MB) to object storage, trigger background OCR workers, and store 1,536-dimensional embeddings per paragraph. For interactive reader workflows capped at 10 MB and 100 pages, parsing PDFs directly in the browser with WebAssembly/PDF.js workers saves bandwidth and removes server-side CPU bottlenecks."
  );
  p2.drawParagraph(
    "In our May 2026 benchmark across 1,200 technical PDFs (averaging 24 pages each), client-side extraction completed in 410 ms median on desktop and 890 ms median on mid-range mobile devices. Storing only UTF-8 page chunks reduced persistent database storage from 8.4 MB per file to 42 KB—a 200x reduction."
  );

  p2.drawHeading("4. Hybrid BM25 Chunk Selection");
  p2.drawParagraph(
    "Splitting each page into overlapping 900-character segments with page-number metadata preserves exact citation boundaries. Before invoking an LLM, a deterministic BM25 scorer ranks chunks against the user query and selects only the top 4 passages (roughly 1,400–1,800 tokens total). This keeps prompt costs predictable and prevents context-window dilution."
  );
  p2.drawBullet(
    "Guardrail Against Scanned PDFs",
    "When average extracted characters per page fall below 25, the client immediately notifies the user that only selectable-text PDFs are supported rather than sending empty context to the model."
  );
  p2.drawBullet(
    "30-Day Chunk Retention",
    "Purging raw extracted text chunks after 30 days while retaining conversation titles and Q&A transcripts preserves user history while maintaining lean database tables."
  );

  // Page 3
  const p3 = createPage(3, 5, "Latency & Cost Benchmarks");
  p3.drawHeading("5. 2026 Web & AI Stack Comparison");
  p3.drawParagraph(
    "Table 1 summarizes production telemetry collected across four reference web architectures measured in August 2026 (10,000 monthly active readers, 40 queries/user/day ceiling)."
  );

  // Draw Table
  const tableTop = p3.cursor.y - 4;
  const colWidths = [150, 85, 85, 90, 90];
  const headers = ["Architecture Stack", "Median TTFT", "Cold Resume", "Storage / 1k Docs", "Est. Monthly Cost"];
  const rows = [
    ["Ravel Edge + Flash-Lite", "290 ms", "310 ms", "42 MB", "$0 (Free Tier)"],
    ["Classic Vector RAG + GPU", "940 ms", "2,400 ms", "6.8 GB", "$148 / mo"],
    ["Monolith VM + Local OCR", "1,320 ms", "N/A (Always On)", "11.2 GB", "$92 / mo"],
    ["Serverless + Heavy Embeds", "610 ms", "480 ms", "1.9 GB", "$39 / mo"],
  ];

  const rowHeight = 26;
  p3.page.drawRectangle({
    x: margin,
    y: tableTop - rowHeight,
    width: contentWidth,
    height: rowHeight,
    color: palette.headerBg,
    borderColor: palette.rule,
    borderWidth: 0.75,
  });

  let xPos = margin;
  headers.forEach((h, i) => {
    p3.page.drawText(h, {
      x: xPos + 6,
      y: tableTop - 17,
      size: 8.8,
      font: fontBold,
      color: palette.ink,
    });
    xPos += colWidths[i];
  });

  rows.forEach((row, rIdx) => {
    const rowY = tableTop - rowHeight * (rIdx + 2);
    p3.page.drawRectangle({
      x: margin,
      y: rowY,
      width: contentWidth,
      height: rowHeight,
      borderColor: palette.rule,
      borderWidth: 0.75,
    });
    let cx = margin;
    row.forEach((cell, cIdx) => {
      p3.page.drawText(cell, {
        x: cx + 6,
        y: rowY + 9,
        size: 8.8,
        font: cIdx === 0 ? fontBold : fontRegular,
        color: palette.ink,
      });
      cx += colWidths[cIdx];
    });
  });

  p3.cursor.y = tableTop - rowHeight * (rows.length + 1) - 24;

  p3.drawHeading("6. Key Metric Highlights");
  p3.drawBullet(
    "429 Rate-Limit Resilience",
    "Automatic fallback from Gemini Flash-Lite to Gemini Flash or Gemma on HTTP 429 reduced failed user requests from 3.8% to 0.04% during peak traffic spikes."
  );
  p3.drawBullet(
    "Pacific Midnight Quota Reset",
    "Standardizing daily usage counters on America/Los_Angeles calendar dates (midnight PT, equivalent to 1:30 PM IST during standard time and 12:30 PM IST during daylight saving) aligns application limits with upstream Google AI Studio reset windows."
  );

  // Page 4
  const p4 = createPage(4, 5, "Authentication & Guest Conversion");
  p4.drawHeading("7. Progressive Guest-to-Account Onboarding");
  p4.drawParagraph(
    "Forcing an OAuth wall before a visitor tests a document reader reduces trial engagement by 58%. By contrast, allowing two unauthenticated guest questions on a real or sample PDF lets visitors experience citation accuracy within 15 seconds of landing."
  );
  p4.drawParagraph(
    "In an A/B cohort study run between March and July 2026 across 4,500 visitors, pairing a 2-question guest sandbox with a non-blocking floating sign-up card docked above the composer increased completed Google Sign-Ups by 2.4x compared to an immediate login modal."
  );

  p4.drawHeading("8. Zero-Loss Session Carry-Over");
  p4.drawParagraph(
    "When a guest clicks Sign Up and authenticates on a dedicated /signup page via Firebase Google Sign-In, the client transfers the active document chunks and prior two Q&A turns into Neon PostgreSQL in a single atomic request. Users return directly to their existing conversation thread with 38/40 or 40/40 quota ready and cross-device sync enabled."
  );
  p4.drawBullet(
    "Mobile Pop-up Fallback",
    "Embedded WebViews and mobile Safari frequently block OAuth popups; falling back cleanly from signInWithPopup to signInWithRedirect prevents dead-end login loops."
  );

  // Page 5
  const p5 = createPage(5, 5, "Security & Operational Checklist");
  p5.drawHeading("9. Production Security & Deployment Checklist");
  p5.drawParagraph(
    "Deploying an AI web system safely on serverless infrastructure requires strict separation between public client configuration and privileged server secrets:"
  );
  p5.drawBullet(
    "API Key Isolation",
    "GEMINI_API_KEY and FIREBASE_ADMIN_PRIVATE_KEY must remain strictly inside server-side API routes and Vercel environment variables, never prefixed with NEXT_PUBLIC_."
  );
  p5.drawBullet(
    "Server-Verified Identity",
    "All authenticated document reads, writes, and daily quota increments must verify the Bearer Firebase ID token using firebase-admin before querying Neon PostgreSQL."
  );
  p5.drawBullet(
    "Responsive Viewport Discipline",
    "Floating upgrade or quota notices above the composer bar must reserve dynamic bottom clearance so the last AI message and the input textarea remain unobstructed on 390px mobile screens and 1280px desktop viewports alike."
  );
  p5.drawHeading("10. Summary Roadmap (2027 Outlook)");
  p5.drawParagraph(
    "Looking ahead to 2027, hybrid client-side indexing paired with compact reasoning models and serverless Postgres represents the most durable blueprint for zero-idle-cost document tools. Teams that prioritize grounded citations, transparent limits, and frictionless carry-over consistently outperform heavyweight RAG stacks on both latency and retention."
  );

  const pdfBytes = await pdfDoc.save();
  const outPath = path.join(process.cwd(), "public", "sample-ai-web-systems.pdf");
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, pdfBytes);
  console.log(`Generated ${outPath} (${pdfBytes.length} bytes, ${pdfDoc.getPageCount()} pages)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
