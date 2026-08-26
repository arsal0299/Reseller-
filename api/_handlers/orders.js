import { db } from "../_lib/db.js";
import { requireCustomer } from "../_lib/auth.js";
import { tempNumb } from "../_lib/tempNumbClient.js";

export default async function handler(req, res) {
  const customerId = requireCustomer(req, res);
  if (!customerId) return;

  if (req.method === "GET") {
    const { data, error } = await db
      .from("number_orders")
      .select("*, service_catalog(display_name)")
      .eq("customer_id", customerId)
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) return res.status(500).json({ error: error.message });
    return res.status(200).json(data);
  }

  if (req.method === "POST") {
    const { serviceCatalogId } = req.body || {};
    if (!serviceCatalogId) return res.status(400).json({ error: "serviceCatalogId required" });

    // 1. Load catalog entry (read-only, no race condition risk here).
    const { data: catalogItem } = await db
      .from("service_catalog")
      .select("*")
      .eq("id", serviceCatalogId)
      .eq("is_enabled", true)
      .single();
    if (!catalogItem) return res.status(404).json({ error: "Service not available" });

    const price = Number(catalogItem.retail_price);

    // 2. Atomically check balance + deduct + create the pending order,
    // all inside one Postgres transaction (see place_number_order in
    // db/schema.sql). This closes the race condition where two
    // concurrent requests from the same customer could both pass a
    // balance check before either one deducts.
    const { data: orderId, error: rpcErr } = await db.rpc("place_number_order", {
      p_customer_id: customerId,
      p_service_catalog_id: serviceCatalogId,
      p_price: price,
      p_server: catalogItem.server,
    });

    if (rpcErr) {
      const msg = rpcErr.message || "";
      if (msg.includes("INSUFFICIENT_BALANCE")) return res.status(402).json({ error: "Insufficient balance" });
      if (msg.includes("CUSTOMER_BANNED")) return res.status(403).json({ error: "Account unavailable" });
      if (msg.includes("CUSTOMER_NOT_FOUND")) return res.status(404).json({ error: "Account not found" });
      return res.status(500).json({ error: "Could not create order" });
    }

    // 3. Call Temp-Numb with the reseller's stored key. Server 4 orders by
    // numeric countryId; servers 1-3 order by country code - see
    // tempNumbClient.js / the mother site's API docs.
    try {
      const result = await tempNumb.requestNumber(
        catalogItem.provider_service,
        {
          server: catalogItem.server,
          country: catalogItem.provider_country || undefined,
          countryId: catalogItem.provider_country_id ?? undefined,
        },
        customerId,
        orderId
      );

      const requestRow = result?.request;
      const providerRequestId = requestRow?.id;
      const phoneNumber = requestRow?.number;

      await db
        .from("number_orders")
        .update({ provider_request_id: providerRequestId, phone_number: phoneNumber, status: "active" })
        .eq("id", orderId);

      return res.status(200).json({ orderId, number: phoneNumber });
    } catch (err) {
      // 4. Refund atomically - never leave the customer charged with nothing delivered.
      await db.rpc("refund_number_order", {
        p_order_id: orderId,
        p_reason: err.insufficientBalance ? "Reseller's Temp-Numb balance insufficient" : "Provider request_number call failed",
        p_new_status: "failed",
      });

      // If this failed because the RESELLER's own Temp-Numb wallet is
      // empty, don't expose that to the child-site customer - show a
      // generic "site under maintenance" message instead. The real
      // reason is logged (provider_api_log + low_balance_alert flag on
      // reseller_settings) so the admin can see it and top up.
      if (err.insufficientBalance) {
        return res.status(503).json({
          error: "This service is temporarily under maintenance. Please try again later.",
          maintenance: true,
        });
      }

      return res.status(502).json({ error: "Provider could not fulfill this order. You have been refunded." });
    }
  }

  res.status(405).end();
}
