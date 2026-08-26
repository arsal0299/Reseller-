import { db } from "../_lib/db.js";

export default async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).end();
  const { data, error } = await db
    .from("announcements")
    .select("id, message, created_at")
    .eq("is_active", true)
    .order("created_at", { ascending: false });
  if (error) return res.status(500).json({ error: error.message });
  res.status(200).json(data);
}
