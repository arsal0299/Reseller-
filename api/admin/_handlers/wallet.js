import { db } from "../../_lib/db.js";
import { requireAdmin } from "../../_lib/auth.js";

// Temp-Numb's public API list has no "my balance" endpoint yet.
// This returns the last manually-synced figure until that's added
// on the mother site. See DESIGN.md for details / recommended fix.
export default async function handler(req, res) {
  if (!(await requireAdmin(req, res))) return;

  if (req.method === "GET") {
    const { data } = await db.from("reseller_settings").select("wallet_cache_balance, wallet_cache_at").maybeSingle();
    return res.status(200).json({
      balance: data?.wallet_cache_balance ?? null,
      lastSyncedAt: data?.wallet_cache_at ?? null,
      note: "Manual figure - Temp-Numb has no balance endpoint yet. Update it below after checking the mother site.",
    });
  }

  if (req.method === "POST") {
    const { balance } = req.body || {};
    if (balance == null) return res.status(400).json({ error: "balance required" });
    const { data: existing } = await db.from("reseller_settings").select("id").maybeSingle();
    if (!existing) return res.status(400).json({ error: "Configure Settings first" });
    await db.from("reseller_settings").update({
      wallet_cache_balance: balance,
      wallet_cache_at: new Date().toISOString(),
      // Admin just confirmed a fresh balance (presumably after topping
      // up on the mother site), so clear the maintenance-mode trigger.
      low_balance_alert: false,
      low_balance_at: null,
    }).eq("id", existing.id);
    return res.status(200).json({ ok: true });
  }

  res.status(405).end();
}
