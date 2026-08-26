import { db } from "../../_lib/db.js";
import { requireCustomer } from "../../_lib/auth.js";

export default async function handler(req, res) {
  const customerId = requireCustomer(req, res);
  if (!customerId) return;

  const { data: customer } = await db
    .from("customers")
    .select("id, email, display_name, wallet_balance, created_at")
    .eq("id", customerId)
    .single();

  if (!customer) return res.status(404).json({ error: "Not found" });
  res.status(200).json(customer);
}
