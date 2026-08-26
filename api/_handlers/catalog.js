import { db } from "../_lib/db.js";

// Public: enabled number services, retail prices only (no wholesale, no key).
export default async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).end();
  const { data, error } = await db
    .from("service_catalog")
    .select("id, provider_service, provider_country, display_name, retail_price")
    .eq("is_enabled", true)
    .order("sort_order");
  if (error) return res.status(500).json({ error: error.message });
  res.status(200).json(data);
}
