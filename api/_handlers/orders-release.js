import { db } from "../_lib/db.js";
import { requireCustomer } from "../_lib/auth.js";
import { tempNumb } from "../_lib/tempNumbClient.js";

// POST /api/orders-release  body: { id }
// Cancels a still-pending number and refunds the customer.
export default async function handler(req, res) {
  const customerId = requireCustomer(req, res);
  if (!customerId) return;
  if (req.method !== "POST") return res.status(405).end();

  const { id } = req.body || {};
  if (!id) return res.status(400).json({ error: "id required" });

  const { data: order } = await db.from("number_orders").select("*").eq("id", id).eq("customer_id", customerId).single();
  if (!order) return res.status(404).json({ error: "Order not found" });
  if (!["pending", "active"].includes(order.status)) {
    return res.status(400).json({ error: "This order can no longer be released" });
  }

  try {
    await tempNumb.releaseNumber(order.provider_request_id, customerId, order.id);
  } catch (err) {
    return res.status(502).json({ error: "Could not release this number right now" });
  }

  await db.rpc("refund_number_order", {
    p_order_id: order.id,
    p_reason: "Released before OTP arrived",
    p_new_status: "released",
  });

  const { data: updated } = await db.from("customers").select("wallet_balance").eq("id", customerId).single();
  res.status(200).json({ ok: true, newBalance: updated?.wallet_balance });
}
