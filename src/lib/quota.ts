import { ensureSchema, getSql, isDatabaseConfigured } from "@/db/client";
import {
  DAILY_USER_LIMIT,
  GUEST_QUESTION_LIMIT,
  RESET_TIME_LABEL,
} from "@/lib/constants";
import type { UsageStatus } from "@/types/ravel";

/**
 * Returns today's calendar date in America/Los_Angeles (Pacific Time),
 * formatted as YYYY-MM-DD so daily quotas reset at midnight PT (~1:30 PM IST).
 */
export function getPacificDateString(date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Los_Angeles",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export async function getUserDailyUsage(userId: string): Promise<UsageStatus> {
  const usageDatePt = getPacificDateString();

  if (!isDatabaseConfigured()) {
    return {
      limit: DAILY_USER_LIMIT,
      used: 0,
      remaining: DAILY_USER_LIMIT,
      resetLabel: RESET_TIME_LABEL,
      usageDatePt,
    };
  }

  await ensureSchema();
  const sql = getSql();
  const rows = await sql`
    SELECT question_count
    FROM daily_usage
    WHERE user_id = ${userId} AND usage_date_pt = ${usageDatePt}::date
    LIMIT 1
  `;

  const used = rows.length > 0 ? Number(rows[0].question_count) : 0;
  return {
    limit: DAILY_USER_LIMIT,
    used,
    remaining: Math.max(0, DAILY_USER_LIMIT - used),
    resetLabel: RESET_TIME_LABEL,
    usageDatePt,
  };
}

/**
 * Atomically checks and increments daily usage for an authenticated user.
 * Returns { allowed, usage }.
 */
export async function consumeUserDailyQuota(
  userId: string
): Promise<{ allowed: boolean; usage: UsageStatus }> {
  const usageDatePt = getPacificDateString();

  if (!isDatabaseConfigured()) {
    return {
      allowed: true,
      usage: {
        limit: DAILY_USER_LIMIT,
        used: 1,
        remaining: DAILY_USER_LIMIT - 1,
        resetLabel: RESET_TIME_LABEL,
        usageDatePt,
      },
    };
  }

  await ensureSchema();
  const sql = getSql();

  const rows = await sql`
    INSERT INTO daily_usage (user_id, usage_date_pt, question_count)
    VALUES (${userId}, ${usageDatePt}::date, 1)
    ON CONFLICT (user_id, usage_date_pt) DO UPDATE SET
      question_count = daily_usage.question_count + 1
    WHERE daily_usage.question_count < ${DAILY_USER_LIMIT}
    RETURNING question_count
  `;

  if (rows.length === 0) {
    const current = await getUserDailyUsage(userId);
    return { allowed: false, usage: current };
  }

  const used = Number(rows[0].question_count);
  return {
    allowed: true,
    usage: {
      limit: DAILY_USER_LIMIT,
      used,
      remaining: Math.max(0, DAILY_USER_LIMIT - used),
      resetLabel: RESET_TIME_LABEL,
      usageDatePt,
    },
  };
}

// Lightweight in-memory guest IP rate limiter (sliding 24h bucket)
const guestIpBuckets = new Map<string, { count: number; windowStart: number }>();
const WINDOW_MS = 24 * 60 * 60 * 1000;

export function checkAndIncrementGuestIp(ip: string): {
  allowed: boolean;
  count: number;
} {
  const key = ip || "unknown-guest";
  const now = Date.now();
  const existing = guestIpBuckets.get(key);

  if (!existing || now - existing.windowStart > WINDOW_MS) {
    guestIpBuckets.set(key, { count: 1, windowStart: now });
    return { allowed: true, count: 1 };
  }

  if (existing.count >= GUEST_QUESTION_LIMIT) {
    return { allowed: false, count: existing.count };
  }

  existing.count += 1;
  guestIpBuckets.set(key, existing);
  return { allowed: true, count: existing.count };
}
