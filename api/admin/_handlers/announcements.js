import { db } from "../../_lib/db.js";
import { requireAdmin } from "../../_lib/auth.js";

export default async function handler(req, res) {
  if (!(await requireAdmin(req, res))) return;

  if (req.method === "GET") {
    const { data, error } = await db.from("announcements").select("*").order("created_at", { ascending: false });
    if (error) return res.status(500).json({ error: error.message });
    return res.status(200).json(data);
  }

  if (req.method === "POST") {
    const { id, message, is_active } = req.body || {};
    if (id) {
      await db.from("announcements").update({ message, is_active }).eq("id", id);
    } else {
      if (!message) return res.status(400).json({ error: "message required" });
      await db.from("announcements").insert({ message, is_active: is_active ?? true });
    }
    return res.status(200).json({ ok: true });
  }

  if (req.method === "DELETE") {
    const { id } = req.query;
    if (!id) return res.status(400).json({ error: "id required" });
    await db.from("announcements").delete().eq("id", id);
    return res.status(200).json({ ok: true });
  }

  res.status(405).end();
}
