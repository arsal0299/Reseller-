import { db } from "../_lib/db.js";
import { requireCustomer } from "../_lib/auth.js";

// Manual top-up request flow: customer says "I sent X", admin approves
// it from the Users dashboard (adjust_balance action) once payment is
// confirmed off-platform. Swap this for a payment gateway webhook later
// without touching the rest of the app - the ledger shape stays the same.
export default async function handler(req, res) {
  const customerId = requireCustomer(req, res);
  if (!customerId) return;
  if (req.method !== "POST") return res.status(405).end();

  const { amount, note } = req.body || {};
  if (!amount || amount <= 0) return res.status(400).json({ error: "Valid amount required" });

  const { error } = await db.from("admin_actions").insert({
    action_type: "topup_requested",
    target_customer_id: customerId,
    details: { amount, note: note || null },
  });
  if (error) return res.status(500).json({ error: error.message });

  res.status(200).json({ ok: true, message: "Top-up request submitted. It will be reviewed and your balance updated shortly." });
}
