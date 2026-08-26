import { db } from "../../_lib/db.js";
import { requireAdmin } from "../../_lib/auth.js";
import { tempNumb } from "../../_lib/tempNumbClient.js";

export default async function handler(req, res) {
  if (!(await requireAdmin(req, res))) return;

  if (req.method === "GET") {
    // ?server=1|2|3|4 (defaults to 1) - which mother-site provider pool
    // to browse. ?service=X also fetches that service's countries.
    const server = req.query.server || "1";
    const serviceForCountries = req.query.service;

    const { data: local } = await db.from("service_catalog").select("*").order("server").order("sort_order");

    let providerServices = [];
    let providerCountries = [];
    let providerError = null;
    try {
      const services = await tempNumb.listServices(server);
      providerServices = services?.services || [];

      if (serviceForCountries) {
        const countries = await tempNumb.listCountries(serviceForCountries, server);
        providerCountries = countries?.countries || [];
      }
    } catch (e) {
      providerError = e.message;
    }

    return res.status(200).json({ local: local || [], provider: providerServices, providerCountries, providerError, server });
  }

  if (req.method === "POST") {
    // Upsert one catalog row: set/adjust retail price, enable flag, display name.
    const {
      id,
      server,
      provider_service,
      provider_country,
      provider_country_id,
      display_name,
      wholesale_price,
      retail_price,
      is_enabled,
    } = req.body || {};

    if (id) {
      const { error } = await db
        .from("service_catalog")
        .update({ display_name, retail_price, is_enabled, updated_at: new Date().toISOString() })
        .eq("id", id);
      if (error) return res.status(500).json({ error: error.message });
      return res.status(200).json({ ok: true });
    }

    if (!provider_service || retail_price == null) {
      return res.status(400).json({ error: "provider_service and retail_price are required" });
    }
    // Server 4 identifies a country by countryId (numeric), not a country
    // code - servers 1/2/3 use provider_country instead. See tempNumbClient.js.
    if (server === "4" && provider_country_id == null) {
      return res.status(400).json({ error: "provider_country_id is required for server 4" });
    }
    if (server !== "4" && !provider_country) {
      return res.status(400).json({ error: "provider_country is required for servers 1-3" });
    }

    const { error } = await db.from("service_catalog").upsert(
      {
        server: server || "1",
        provider_service,
        provider_country: provider_country || null,
        provider_country_id: provider_country_id != null ? Number(provider_country_id) : null,
        display_name: display_name || provider_service,
        wholesale_price: wholesale_price || 0,
        retail_price,
        is_enabled: is_enabled ?? true,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "server,provider_service,provider_country,provider_country_id" }
    );
    if (error) return res.status(500).json({ error: error.message });
    return res.status(200).json({ ok: true });
  }

  if (req.method === "DELETE") {
    const { id } = req.query;
    if (!id) return res.status(400).json({ error: "id required" });
    await db.from("service_catalog").delete().eq("id", id);
    return res.status(200).json({ ok: true });
  }

  res.status(405).end();
}
