import { db } from "../../_lib/db.js";
import { requireAdmin } from "../../_lib/auth.js";

// POST - bumps admin_session_version, instantly invalidating every admin
// cookie ever issued (including the one making this request - the admin
// will need to log in again). Use this if a device/session is ever
// suspected of being compromised.
export default async function handler(req, res) {
  if (!(await requireAdmin(req, res))) return;
  if (req.method !== "POST") return res.status(405).end();

  const { data: existing } = await db.from("reseller_settings").select("id, admin_session_version").maybeSingle();
  if (!existing) return res.status(400).json({ error: "Settings not configured yet" });

  await db.from("reseller_settings").update({ admin_session_version: (existing.admin_session_version || 1) + 1 }).eq("id", existing.id);
  res.status(200).json({ ok: true });
}
