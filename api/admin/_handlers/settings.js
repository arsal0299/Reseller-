import { db } from "../../_lib/db.js";
import { requireAdmin } from "../../_lib/auth.js";
import { encrypt } from "../../_lib/crypto.js";

export default async function handler(req, res) {
  if (!(await requireAdmin(req, res))) return;

  if (req.method === "GET") {
    const { data } = await db.from("reseller_settings").select("*").maybeSingle();
    if (!data) return res.status(200).json({ configured: false });
    // Never return the encrypted key or decrypted key to the client.
    const { api_key_encrypted, ...safe } = data;
    return res.status(200).json({ configured: !!api_key_encrypted, ...safe });
  }

  if (req.method === "POST") {
    const { site_name, logo_url, primary_color, api_key } = req.body || {};
    const { data: existing } = await db.from("reseller_settings").select("id").maybeSingle();

    const payload = {
      site_name,
      logo_url,
      primary_color,
      updated_at: new Date().toISOString(),
    };

    if (api_key) {
      payload.api_key_encrypted = encrypt(api_key);
      payload.api_key_last4 = api_key.slice(-4);
    }

    if (existing) {
      await db.from("reseller_settings").update(payload).eq("id", existing.id);
    } else {
      await db.from("reseller_settings").insert(payload);
    }

    return res.status(200).json({ ok: true });
  }

  res.status(405).end();
}
