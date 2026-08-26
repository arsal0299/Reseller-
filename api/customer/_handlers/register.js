import bcrypt from "bcryptjs";
import { db } from "../../_lib/db.js";
import { setCustomerCookie } from "../../_lib/auth.js";
import { checkRateLimit, recordAttempt, getClientIp } from "../../_lib/rateLimit.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();

  const ip = getClientIp(req);
  const allowed = await checkRateLimit("register", ip);
  if (!allowed) {
    return res.status(429).json({ error: "Too many signup attempts from this connection. Please try again later." });
  }
  await recordAttempt("register", ip);

  const { email, password, display_name } = req.body || {};
  if (!email || !password || password.length < 6) {
    return res.status(400).json({ error: "Valid email and password (6+ chars) required" });
  }

  const { data: existing } = await db.from("customers").select("id").eq("email", email.toLowerCase()).maybeSingle();
  if (existing) return res.status(409).json({ error: "An account with that email already exists" });

  const password_hash = await bcrypt.hash(password, 10);
  const { data: customer, error } = await db
    .from("customers")
    .insert({ email: email.toLowerCase(), password_hash, display_name: display_name || null })
    .select("id")
    .single();

  if (error || !customer) return res.status(500).json({ error: "Could not create account" });

  setCustomerCookie(res, customer.id);
  res.status(201).json({ id: customer.id });
}
