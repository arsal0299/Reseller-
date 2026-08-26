// Single serverless function that dispatches all /api/admin/* requests
// by URL slug. Vercel's Hobby plan caps a deployment at 12 serverless
// functions - one file per route would blow past that (13 admin routes
// alone). Folding them behind one catch-all keeps every route working
// at the exact same URL while using only 1 function slot.
import twoFactor from "./_handlers/2fa.js";
import alerts from "./_handlers/alerts.js";
import announcements from "./_handlers/announcements.js";
import catalog from "./_handlers/catalog.js";
import login from "./_handlers/login.js";
import logout from "./_handlers/logout.js";
import orders from "./_handlers/orders.js";
import revokeSessions from "./_handlers/revoke-sessions.js";
import settings from "./_handlers/settings.js";
import smmCatalog from "./_handlers/smm-catalog.js";
import smmOrders from "./_handlers/smm-orders.js";
import users from "./_handlers/users.js";
import wallet from "./_handlers/wallet.js";

const routes = {
  "2fa": twoFactor,
  alerts,
  announcements,
  catalog,
  login,
  logout,
  orders,
  "revoke-sessions": revokeSessions,
  settings,
  "smm-catalog": smmCatalog,
  "smm-orders": smmOrders,
  users,
  wallet,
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
