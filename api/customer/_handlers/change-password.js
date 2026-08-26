import bcrypt from "bcryptjs";
import { db } from "../../_lib/db.js";
import { requireCustomer } from "../../_lib/auth.js";

// POST { currentPassword, newPassword }
// Requires the current password, unlike the "forgot password" flow which
// relies on an emailed token instead - this is for a logged-in customer
// who just wants to change their password from their account.
export default async function handler(req, res) {
  const customerId = requireCustomer(req, res);
  if (!customerId) return;
  if (req.method !== "POST") return res.status(405).end();

  const { currentPassword, newPassword } = req.body || {};
  if (!currentPassword || !newPassword || newPassword.length < 6) {
    return res.status(400).json({ error: "Current password and a new password (6+ chars) are required" });
  }

  const { data: customer } = await db.from("customers").select("password_hash").eq("id", customerId).single();
  if (!customer) return res.status(404).json({ error: "Account not found" });

  const ok = await bcrypt.compare(currentPassword, customer.password_hash);
  if (!ok) return res.status(401).json({ error: "Current password is incorrect" });

  const password_hash = await bcrypt.hash(newPassword, 10);
  await db.from("customers").update({ password_hash }).eq("id", customerId);

  res.status(200).json({ ok: true });
}
