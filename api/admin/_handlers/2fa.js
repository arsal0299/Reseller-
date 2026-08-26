import { db } from "../../_lib/db.js";
import { requireAdmin } from "../../_lib/auth.js";
import { encrypt, decrypt } from "../../_lib/crypto.js";
import { generateSecret, verifyTotp, buildOtpAuthUrl } from "../../_lib/totp.js";

// GET  -> { enabled: boolean }
// POST { action: "setup" }                  -> generates a new (not-yet-active) secret
// POST { action: "enable",  code: "123456" } -> confirms the code, turns 2FA on
// POST { action: "disable", code: "123456" } -> requires a valid code to turn 2FA off
export default async function handler(req, res) {
  if (!(await requireAdmin(req, res))) return;

  const { data: existing } = await db.from("reseller_settings").select("id, totp_enabled, totp_secret_encrypted").maybeSingle();
  if (!existing) return res.status(400).json({ error: "Configure Admin -> Settings first (site needs a reseller_settings row)" });

  if (req.method === "GET") {
    return res.status(200).json({ enabled: !!existing.totp_enabled });
  }

  if (req.method === "POST") {
    const { action, code } = req.body || {};

    if (action === "setup") {
      const secret = generateSecret();
      await db.from("reseller_settings").update({ totp_secret_encrypted: encrypt(secret), totp_enabled: false }).eq("id", existing.id);
      const otpauthUrl = buildOtpAuthUrl(secret, process.env.ADMIN_USERNAME || "admin", "ResellerAdmin");
      return res.status(200).json({ secret, otpauthUrl });
    }

    if (action === "enable") {
      if (!existing.totp_secret_encrypted) return res.status(400).json({ error: "Run setup first" });
      const secret = decrypt(existing.totp_secret_encrypted);
      if (!verifyTotp(secret, code)) return res.status(401).json({ error: "Invalid code" });
      await db.from("reseller_settings").update({ totp_enabled: true }).eq("id", existing.id);
      return res.status(200).json({ ok: true });
    }

    if (action === "disable") {
      if (!existing.totp_enabled || !existing.totp_secret_encrypted) return res.status(400).json({ error: "2FA is not enabled" });
      const secret = decrypt(existing.totp_secret_encrypted);
      if (!verifyTotp(secret, code)) return res.status(401).json({ error: "Invalid code" });
      await db.from("reseller_settings").update({ totp_enabled: false, totp_secret_encrypted: null }).eq("id", existing.id);
      return res.status(200).json({ ok: true });
    }

    return res.status(400).json({ error: "Unknown action" });
  }

  res.status(405).end();
}
