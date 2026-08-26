import { db } from "../../_lib/db.js";
import { requireAdmin } from "../../_lib/auth.js";

export default async function handler(req, res) {
  if (!(await requireAdmin(req, res))) return;
  if (req.method !== "GET") return res.status(405).end();

  const { data, error } = await db
    .from("number_orders")
    .select("*, customers(email, display_name), service_catalog(display_name, provider_service, provider_country)")
    .order("created_at", { ascending: false })
    .limit(200);

  if (error) return res.status(500).json({ error: error.message });
  res.status(200).json(data);
}
