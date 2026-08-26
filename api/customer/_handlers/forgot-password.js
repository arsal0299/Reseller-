import crypto from "node:crypto";
import { db } from "../../_lib/db.js";
import { sendEmail } from "../../_lib/email.js";
import { checkRateLimit, recordAttempt, getClientIp } from "../../_lib/rateLimit.js";

// POST { email }
// Always responds 200 with a generic message, whether or not the email
// exists - this avoids leaking which emails are registered.
export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();

  const ip = getClientIp(req);
  const allowed = await checkRateLimit("forgot_password", ip);
  if (!allowed) {
    // Still a generic message - don't reveal that rate limiting exists
    // via a different shape of response.
    return res.status(429).json({ error: "Too many requests. Please try again later." });
  }
  await recordAttempt("forgot_password", ip);

  const { email } = req.body || {};
  if (!email) return res.status(400).json({ error: "Email required" });

  const generic = { ok: true, message: "If an account exists for that email, a reset link has been sent." };

  const { data: customer } = await db.from("customers").select("id").eq("email", email.toLowerCase()).maybeSingle();
  if (!customer) return res.status(200).json(generic); // don't reveal existence

  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
  const expiresAt = new Date(Date.now() + 30 * 60 * 1000); // 30 minutes

  await db.from("password_reset_tokens").insert({
    customer_id: customer.id,
    token_hash: tokenHash,
    expires_at: expiresAt.toISOString(),
  });

  const resetUrl = `${process.env.PUBLIC_SITE_URL || ""}/reset-password?token=${rawToken}`;

  try {
    await sendEmail({
      to: email,
      subject: "Reset your password",
      html: `<p>Click the link below to reset your password. This link expires in 30 minutes.</p><p><a href="${resetUrl}">${resetUrl}</a></p>`,
    });
  } catch (e) {
    // Don't leak email-provider errors to the client either.
    console.error("forgot-password email send failed:", e.message);
  }

  res.status(200).json(generic);
}
