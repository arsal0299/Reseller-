import { db } from "../../_lib/db.js";
import { requireCustomer } from "../../_lib/auth.js";

export default async function handler(req, res) {
  const customerId = requireCustomer(req, res);
  if (!customerId) return;
  if (req.method !== "POST") return res.status(405).end();

  const { display_name } = req.body || {};
  const { error } = await db.from("customers").update({ display_name: display_name || null }).eq("id", customerId);
  if (error) return res.status(500).json({ error: error.message });

  res.status(200).json({ ok: true });
}
