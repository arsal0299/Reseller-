import { db } from "../../_lib/db.js";
import { requireAdmin } from "../../_lib/auth.js";
import { tempNumb } from "../../_lib/tempNumbClient.js";

export default async function handler(req, res) {
  if (!(await requireAdmin(req, res))) return;

  if (req.method === "GET") {
    const { data: local } = await db.from("smm_catalog").select("*");
    let providerServices = [];
    try {
      const services = await tempNumb.listSmmServices();
      providerServices = Array.isArray(services) ? services : services?.services || [];
    } catch (e) {
      return res.status(200).json({ local: local || [], provider: [], providerError: e.message });
    }
    return res.status(200).json({ local: local || [], provider: providerServices });
  }

  if (req.method === "POST") {
    const {
      id,
      provider_service_id,
      display_name,
      category,
      wholesale_rate_per_1000,
      retail_rate_per_1000,
      min_quantity,
      max_quantity,
      is_enabled,
    } = req.body || {};

    if (id) {
      const { error } = await db
        .from("smm_catalog")
        .update({ display_name, retail_rate_per_1000, is_enabled, min_quantity, max_quantity, updated_at: new Date().toISOString() })
        .eq("id", id);
      if (error) return res.status(500).json({ error: error.message });
      return res.status(200).json({ ok: true });
    }

    if (!provider_service_id || retail_rate_per_1000 == null) {
      return res.status(400).json({ error: "provider_service_id, retail_rate_per_1000 required" });
    }

    const { error } = await db.from("smm_catalog").upsert(
      {
        provider_service_id,
        display_name: display_name || provider_service_id,
        category,
        wholesale_rate_per_1000: wholesale_rate_per_1000 || 0,
        retail_rate_per_1000,
        min_quantity: min_quantity || 1,
        max_quantity: max_quantity || 10000,
        is_enabled: is_enabled ?? true,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "provider_service_id" }
    );
    if (error) return res.status(500).json({ error: error.message });
    return res.status(200).json({ ok: true });
  }

  if (req.method === "DELETE") {
    const { id } = req.query;
    if (!id) return res.status(400).json({ error: "id required" });
    await db.from("smm_catalog").delete().eq("id", id);
    return res.status(200).json({ ok: true });
  }

  res.status(405).end();
}
