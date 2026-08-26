import { db } from "../../_lib/db.js";
import { requireAdmin } from "../../_lib/auth.js";

// Lightweight endpoint the admin UI polls to show a "top up your
// Temp-Numb balance" banner. Set automatically by tempNumbClient.js
// when a provider call fails with an insufficient-balance signal.
export default async function handler(req, res) {
  if (!(await requireAdmin(req, res))) return;
  if (req.method !== "GET") return res.status(405).end();

  const { data } = await db.from("reseller_settings").select("low_balance_alert, low_balance_at").maybeSingle();
  res.status(200).json({
    lowBalance: !!data?.low_balance_alert,
    at: data?.low_balance_at ?? null,
  });
}
