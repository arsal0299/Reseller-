import { db } from "../../_lib/db.js";
import { requireAdmin } from "../../_lib/auth.js";

// GET: list customers
// POST { action: "ban"|"unban", customer_id }
// POST { action: "adjust_balance", customer_id, amount, note }
export default async function handler(req, res) {
  if (!(await requireAdmin(req, res))) return;

  if (req.method === "GET") {
    const { data, error } = await db
      .from("customers")
      .select("id, email, display_name, wallet_balance, is_banned, created_at")
      .order("created_at", { ascending: false })
      .limit(500);
    if (error) return res.status(500).json({ error: error.message });
    return res.status(200).json(data);
  }

  if (req.method === "POST") {
    const { action, customer_id, amount, note } = req.body || {};
    if (!customer_id) return res.status(400).json({ error: "customer_id required" });

    if (action === "ban" || action === "unban") {
      await db.from("customers").update({ is_banned: action === "ban" }).eq("id", customer_id);
      await db.from("admin_actions").insert({ action_type: action, target_customer_id: customer_id });
      return res.status(200).json({ ok: true });
    }

    if (action === "adjust_balance") {
      if (amount == null) return res.status(400).json({ error: "amount required" });
      const { data: customer } = await db.from("customers").select("wallet_balance").eq("id", customer_id).single();
      if (!customer) return res.status(404).json({ error: "Customer not found" });

      const newBalance = Number(customer.wallet_balance) + Number(amount);
      await db.from("customers").update({ wallet_balance: newBalance }).eq("id", customer_id);
      await db.from("wallet_transactions").insert({
        customer_id,
        amount,
        type: "admin_adjustment",
        note: note || null,
      });
      await db.from("admin_actions").insert({
        action_type: "balance_adjust",
        target_customer_id: customer_id,
        details: { amount, note },
      });
      return res.status(200).json({ ok: true, newBalance });
    }

    return res.status(400).json({ error: "Unknown action" });
  }

  res.status(405).end();
}
