import { db } from "../_lib/db.js";

export default async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).end();
  const { data, error } = await db
    .from("smm_catalog")
    .select("id, display_name, category, retail_rate_per_1000, min_quantity, max_quantity")
    .eq("is_enabled", true);
  if (error) return res.status(500).json({ error: error.message });
  res.status(200).json(data);
}
