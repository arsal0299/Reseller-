import { db } from "../../_lib/db.js";
import { decrypt } from "../../_lib/crypto.js";
import { verifyTotp } from "../../_lib/totp.js";
import { setAdminCookie } from "../../_lib/auth.js";
import { checkRateLimit, recordAttempt, getClientIp } from "../../_lib/rateLimit.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();

  const ip = getClientIp(req);
  const allowed = await checkRateLimit("admin_login", ip);
  if (!allowed) {
    return res.status(429).json({ error: "Too many login attempts. Please try again in a few minutes." });
  }
  await recordAttempt("admin_login", ip);

  const { username, password, code } = req.body || {};

  if (username !== process.env.ADMIN_USERNAME || password !== process.env.ADMIN_PASSWORD) {
    return res.status(401).json({ error: "Invalid admin credentials" });
  }

  const { data: settings } = await db
    .from("reseller_settings")
    .select("totp_enabled, totp_secret_encrypted")
    .maybeSingle();

  if (settings?.totp_enabled && settings.totp_secret_encrypted) {
    if (!code) {
      // First factor passed - tell the client to prompt for a 2FA code
      // before we issue a session cookie.
      return res.status(200).json({ requires2fa: true });
    }
    const secret = decrypt(settings.totp_secret_encrypted);
    if (!verifyTotp(secret, code)) {
      return res.status(401).json({ error: "Invalid 2FA code" });
    }
  }

  await setAdminCookie(res);
  res.status(200).json({ ok: true });
}
