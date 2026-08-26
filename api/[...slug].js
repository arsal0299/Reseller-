// Root-level catch-all for customer-facing routes that live directly
// under /api/* (catalog, orders, etc - not /api/admin/* or
// /api/customer/*, which have their own more specific catch-alls that
// Vercel matches first). Same one-function-per-group strategy as the
// admin and customer dispatchers, to stay under the Hobby-plan
// serverless function limit.
import announcements from "./_handlers/announcements.js";
import catalog from "./_handlers/catalog.js";
import ordersOtp from "./_handlers/orders-otp.js";
import ordersRelease from "./_handlers/orders-release.js";
import orders from "./_handlers/orders.js";
import smmCatalog from "./_handlers/smm-catalog.js";
import smmOrders from "./_handlers/smm-orders.js";
import walletTopup from "./_handlers/wallet-topup.js";

const routes = {
  announcements,
  catalog,
  "orders-otp": ordersOtp,
  "orders-release": ordersRelease,
  orders,
  "smm-catalog": smmCatalog,
  "smm-orders": smmOrders,
  "wallet-topup": walletTopup,
};

export default async function handler(req, res) {
  const slugParts = Array.isArray(req.query.slug) ? req.query.slug : [req.query.slug];
  const route = slugParts[0];
  const target = routes[route];

  if (!target) {
    return res.status(404).json({ error: "Not found" });
  }
  return target(req, res);
}
