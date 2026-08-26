import { db } from "./db.js";

const WINDOW_MINUTES = 15;
const MAX_ATTEMPTS = 8; // per scope, per identifier, per window

export function getClientIp(req) {
  const fwd = req.headers["x-forwarded-for"];
  if (fwd) return fwd.split(",")[0].trim();
  return req.socket?.remoteAddress || "unknown";
}

// Returns true if the request is allowed, false if rate-limited.
// Call this BEFORE doing any real work (password checks, etc), and call
// recordAttempt() regardless of whether the attempt succeeds or fails.
export async function checkRateLimit(scope, identifier) {
  const windowStart = new Date(Date.now() - WINDOW_MINUTES * 60 * 1000).toISOString();
  const { count } = await db
    .from("auth_attempts")
    .select("id", { count: "exact", head: true })
    .eq("scope", scope)
    .eq("identifier", identifier)
    .gte("created_at", windowStart);

  return (count || 0) < MAX_ATTEMPTS;
}

export async function recordAttempt(scope, identifier) {
  await db.from("auth_attempts").insert({ scope, identifier });
}
