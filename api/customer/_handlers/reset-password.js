import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { db } from "../../_lib/db.js";

// POST { token, newPassword }
export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();
  const { token, newPassword } = req.body || {};
  if (!token || !newPassword || newPassword.length < 6) {
    return res.status(400).json({ error: "Token and a password (6+ chars) are required" });
  }

  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");

  const { data: row } = await db
    .from("password_reset_tokens")
    .select("*")
    .eq("token_hash", tokenHash)
    .is("used_at", null)
    .maybeSingle();

  if (!row || new Date(row.expires_at) < new Date()) {
    return res.status(400).json({ error: "This reset link is invalid or has expired" });
  }

  const password_hash = await bcrypt.hash(newPassword, 10);
  await db.from("customers").update({ password_hash }).eq("id", row.customer_id);
  await db.from("password_reset_tokens").update({ used_at: new Date().toISOString() }).eq("id", row.id);

  res.status(200).json({ ok: true });
}
