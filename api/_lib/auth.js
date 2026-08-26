import jwt from "jsonwebtoken";
import { db } from "./db.js";

const SECRET = process.env.JWT_SECRET;
const COOKIE_NAME = "session";
const ADMIN_COOKIE_NAME = "admin_session";

function parseCookies(req) {
  const header = req.headers.cookie || "";
  return Object.fromEntries(
    header.split(";").filter(Boolean).map((c) => {
      const [k, ...v] = c.trim().split("=");
      return [k, decodeURIComponent(v.join("="))];
    })
  );
}

export function setCookie(res, name, value, maxAgeSeconds, sameSite = "Lax") {
  const attrs = [
    `${name}=${encodeURIComponent(value)}`,
    "Path=/",
    "HttpOnly",
    `SameSite=${sameSite}`,
    process.env.NODE_ENV === "production" ? "Secure" : "",
    `Max-Age=${maxAgeSeconds}`,
  ].filter(Boolean);
  res.setHeader("Set-Cookie", attrs.join("; "));
}

export function clearCookie(res, name) {
  res.setHeader("Set-Cookie", `${name}=; Path=/; HttpOnly; Max-Age=0`);
}

export function signCustomerToken(customerId) {
  return jwt.sign({ customerId }, SECRET, { expiresIn: "7d" });
}

// `v` (session version) is bumped by "Log out all sessions" in the admin
// panel - any previously-issued token carrying an old version number is
// rejected on the next check, even if the JWT itself hasn't expired yet.
// This is the recovery lever if an admin cookie is ever stolen/leaked.
export function signAdminToken(version) {
  return jwt.sign({ admin: true, v: version }, SECRET, { expiresIn: "12h" });
}

export function setCustomerCookie(res, customerId) {
  setCookie(res, COOKIE_NAME, signCustomerToken(customerId), 7 * 24 * 3600, "Lax");
}

export async function setAdminCookie(res) {
  const { data } = await db.from("reseller_settings").select("admin_session_version").maybeSingle();
  const version = data?.admin_session_version ?? 1;
  // Strict, not Lax: the admin panel is never linked to from another site,
  // so there's no legitimate cross-site navigation case to support here -
  // this fully blocks CSRF against admin endpoints via cookie replay.
  setCookie(res, ADMIN_COOKIE_NAME, signAdminToken(version), 12 * 3600, "Strict");
}

// Returns customerId or null. Never throws.
export function getCustomerId(req) {
  try {
    const cookies = parseCookies(req);
    const token = cookies[COOKIE_NAME];
    if (!token) return null;
    const payload = jwt.verify(token, SECRET);
    return payload.customerId || null;
  } catch {
    return null;
  }
}

export async function isAdmin(req) {
  try {
    const cookies = parseCookies(req);
    const token = cookies[ADMIN_COOKIE_NAME];
    if (!token) return false;
    const payload = jwt.verify(token, SECRET);
    if (payload.admin !== true) return false;

    const { data } = await db.from("reseller_settings").select("admin_session_version").maybeSingle();
    const currentVersion = data?.admin_session_version ?? 1;
    return payload.v === currentVersion;
  } catch {
    return false;
  }
}

// Middleware-style guards for use at the top of a handler.
export function requireCustomer(req, res) {
  const customerId = getCustomerId(req);
  if (!customerId) {
    res.status(401).json({ error: "Not authenticated" });
    return null;
  }
  return customerId;
}

export async function requireAdmin(req, res) {
  if (!(await isAdmin(req))) {
    res.status(401).json({ error: "Admin authentication required" });
    return false;
  }
  return true;
}
