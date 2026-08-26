import bcrypt from "bcryptjs";
import { db } from "../../_lib/db.js";
import { setCustomerCookie } from "../../_lib/auth.js";
import { checkRateLimit, recordAttempt, getClientIp } from "../../_lib/rateLimit.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();

  const ip = getClientIp(req);
  const allowed = await checkRateLimit("login", ip);
  if (!allowed) {
    return res.status(429).json({ error: "Too many login attempts. Please try again in a few minutes." });
  }
  await recordAttempt("login", ip);

  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ error: "Email and password required" });

  const { data: customer } = await db
    .from("customers")
    .select("id, password_hash, is_banned")
    .eq("email", email.toLowerCase())
    .maybeSingle();

  if (!customer) return res.status(401).json({ error: "Invalid email or password" });
  if (customer.is_banned) return res.status(403).json({ error: "This account has been suspended" });

  const ok = await bcrypt.compare(password, customer.password_hash);
  if (!ok) return res.status(401).json({ error: "Invalid email or password" });

  setCustomerCookie(res, customer.id);
  res.status(200).json({ id: customer.id });
}
