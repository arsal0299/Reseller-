import { db } from "../_lib/db.js";
import { requireCustomer } from "../_lib/auth.js";
import { tempNumb } from "../_lib/tempNumbClient.js";

// GET /api/orders-otp?id=<number_orders.id>
// Polls Temp-Numb for the OTP on a specific order owned by this customer.
export default async function handler(req, res) {
  const customerId = requireCustomer(req, res);
  if (!customerId) return;
  if (req.method !== "GET") return res.status(405).end();

  const { id } = req.query;
  if (!id) return res.status(400).json({ error: "id required" });

  const { data: order } = await db
    .from("number_orders")
    .select("*")
    .eq("id", id)
    .eq("customer_id", customerId)
    .single();
  if (!order) return res.status(404).json({ error: "Order not found" });

  if (order.otp_code) {
    return res.status(200).json({ otp: order.otp_code, status: order.status });
  }
  if (!["pending", "active"].includes(order.status)) {
    return res.status(200).json({ otp: null, status: order.status });
  }

  try {
    const result = await tempNumb.checkOtp(order.provider_request_id, customerId, order.id);
    const otp = result?.otp || null;

    if (otp) {
      await db
        .from("number_orders")
        .update({ otp_code: otp, otp_received_at: new Date().toISOString(), status: "completed" })
        .eq("id", order.id);
      return res.status(200).json({ otp, status: "completed" });
    }

    if (result?.status === "expired") {
      // The mother site auto-expired the hold on its side (OTP window ran
      // out) - refund the child-site customer too, atomically.
      await db.rpc("refund_number_order", {
        p_order_id: order.id,
        p_reason: "Number expired on provider before OTP arrived",
        p_new_status: "expired",
      });
      return res.status(200).json({ otp: null, status: "expired" });
    }

    return res.status(200).json({ otp: null, status: order.status });
  } catch (err) {
    return res.status(502).json({ error: "Could not check OTP right now, try again shortly" });
  }
}
