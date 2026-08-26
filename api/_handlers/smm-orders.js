import { db } from "../_lib/db.js";
import { requireCustomer } from "../_lib/auth.js";
import { tempNumb } from "../_lib/tempNumbClient.js";

export default async function handler(req, res) {
  const customerId = requireCustomer(req, res);
  if (!customerId) return;

  if (req.method === "GET") {
    const { data, error } = await db
      .from("smm_orders")
      .select("*, smm_catalog(display_name)")
      .eq("customer_id", customerId)
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) return res.status(500).json({ error: error.message });
    return res.status(200).json(data);
  }

  if (req.method === "POST") {
    const { smmCatalogId, link, quantity } = req.body || {};
    if (!smmCatalogId || !link || !quantity) {
      return res.status(400).json({ error: "smmCatalogId, link, quantity required" });
    }

    const { data: catalogItem } = await db
      .from("smm_catalog")
      .select("*")
      .eq("id", smmCatalogId)
      .eq("is_enabled", true)
      .single();
    if (!catalogItem) return res.status(404).json({ error: "Service not available" });

    if (quantity < catalogItem.min_quantity || quantity > catalogItem.max_quantity) {
      return res.status(400).json({ error: `Quantity must be between ${catalogItem.min_quantity} and ${catalogItem.max_quantity}` });
    }

    const price = (Number(catalogItem.retail_rate_per_1000) / 1000) * Number(quantity);

    // Atomic balance check + deduct + order creation (see place_smm_order
    // in db/schema.sql) - same race-condition fix as the number-order flow.
    const { data: orderId, error: rpcErr } = await db.rpc("place_smm_order", {
      p_customer_id: customerId,
      p_smm_catalog_id: smmCatalogId,
      p_link: link,
      p_quantity: quantity,
      p_price: price,
    });

    if (rpcErr) {
      const msg = rpcErr.message || "";
      if (msg.includes("INSUFFICIENT_BALANCE")) return res.status(402).json({ error: "Insufficient balance" });
      if (msg.includes("CUSTOMER_BANNED")) return res.status(403).json({ error: "Account unavailable" });
      if (msg.includes("CUSTOMER_NOT_FOUND")) return res.status(404).json({ error: "Account not found" });
      return res.status(500).json({ error: "Could not create order" });
    }

    try {
      const result = await tempNumb.placeSmmOrder(catalogItem.provider_service_id, quantity, link, customerId, orderId);
      const providerOrderId = result?.orderId || result?.order_id || result?.id;

      await db.from("smm_orders").update({ provider_order_id: providerOrderId, status: "in_progress" }).eq("id", orderId);
      return res.status(200).json({ orderId });
    } catch (err) {
      await db.rpc("refund_smm_order", {
        p_order_id: orderId,
        p_reason: err.insufficientBalance ? "Reseller's Temp-Numb balance insufficient" : "Provider smm/order call failed",
      });

      if (err.insufficientBalance) {
        return res.status(503).json({
          error: "This service is temporarily under maintenance. Please try again later.",
          maintenance: true,
        });
      }

      return res.status(502).json({ error: "Provider could not place this order. You have been refunded." });
    }
  }

  res.status(405).end();
}
