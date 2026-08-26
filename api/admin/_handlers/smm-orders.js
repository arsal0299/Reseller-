import { db } from "../../_lib/db.js";
import { requireAdmin } from "../../_lib/auth.js";

export default async function handler(req, res) {
  if (!(await requireAdmin(req, res))) return;
  if (req.method !== "GET") return res.status(405).end();

  const { data, error } = await db
    .from("smm_orders")
    .select("*, customers(email, display_name), smm_catalog(display_name)")
    .order("created_at", { ascending: false })
    .limit(200);

  if (error) return res.status(500).json({ error: error.message });
  res.status(200).json(data);
}
