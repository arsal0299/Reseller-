// SINGLE catch-all for the entire /api/* surface. This is deliberate -
// an earlier version split this into api/[...slug].js,
// api/admin/[...slug].js, and api/customer/[...slug].js, relying on
// Vercel matching the more specific nested catch-all first. In practice
// that precedence isn't guaranteed for plain (non-framework) serverless
// functions, and /api/customer/* / /api/admin/* requests were landing on
// THIS file's routing table instead, with nothing matching "customer" or
// "admin" as a route name - hence the "Not found" errors. Using one
// dispatcher for everything removes that ambiguity entirely, and still
// uses only 1 of the 12 functions the Hobby plan allows.

// --- customer/* handlers ---
import customerChangePassword from "./customer/_handlers/change-password.js";
import customerForgotPassword from "./customer/_handlers/forgot-password.js";
import customerLogin from "./customer/_handlers/login.js";
import customerLogout from "./customer/_handlers/logout.js";
import customerMe from "./customer/_handlers/me.js";
import customerRegister from "./customer/_handlers/register.js";
import customerResetPassword from "./customer/_handlers/reset-password.js";
import customerUpdateProfile from "./customer/_handlers/update-profile.js";

// --- admin/* handlers ---
import adminTwoFactor from "./admin/_handlers/2fa.js";
import adminAlerts from "./admin/_handlers/alerts.js";
import adminAnnouncements from "./admin/_handlers/announcements.js";
import adminCatalog from "./admin/_handlers/catalog.js";
import adminLogin from "./admin/_handlers/login.js";
import adminLogout from "./admin/_handlers/logout.js";
import adminOrders from "./admin/_handlers/orders.js";
import adminRevokeSessions from "./admin/_handlers/revoke-sessions.js";
import adminSettings from "./admin/_handlers/settings.js";
import adminSmmCatalog from "./admin/_handlers/smm-catalog.js";
import adminSmmOrders from "./admin/_handlers/smm-orders.js";
import adminUsers from "./admin/_handlers/users.js";
import adminWallet from "./admin/_handlers/wallet.js";

// --- root-level (customer-facing) handlers ---
import announcements from "./_handlers/announcements.js";
import catalog from "./_handlers/catalog.js";
import ordersOtp from "./_handlers/orders-otp.js";
import ordersRelease from "./_handlers/orders-release.js";
import orders from "./_handlers/orders.js";
import smmCatalog from "./_handlers/smm-catalog.js";
import smmOrders from "./_handlers/smm-orders.js";
import walletTopup from "./_handlers/wallet-topup.js";

const customerRoutes = {
  "change-password": customerChangePassword,
  "forgot-password": customerForgotPassword,
  login: customerLogin,
  logout: customerLogout,
  me: customerMe,
  register: customerRegister,
  "reset-password": customerResetPassword,
  "update-profile": customerUpdateProfile,
};

const adminRoutes = {
  "2fa": adminTwoFactor,
  alerts: adminAlerts,
  announcements: adminAnnouncements,
  catalog: adminCatalog,
  login: adminLogin,
  logout: adminLogout,
  orders: adminOrders,
  "revoke-sessions": adminRevokeSessions,
  settings: adminSettings,
  "smm-catalog": adminSmmCatalog,
  "smm-orders": adminSmmOrders,
  users: adminUsers,
  wallet: adminWallet,
};

const rootRoutes = {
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
  const slugParts = Array.isArray(req.query.slug) ? req.query.slug : [req.query.slug].filter(Boolean);

  if (slugParts[0] === "customer") {
    const target = customerRoutes[slugParts[1]];
    if (!target) return res.status(404).json({ error: "Not found" });
    return target(req, res);
  }

  if (slugParts[0] === "admin") {
    const target = adminRoutes[slugParts[1]];
    if (!target) return res.status(404).json({ error: "Not found" });
    return target(req, res);
  }

  const target = rootRoutes[slugParts[0]];
  if (!target) return res.status(404).json({ error: "Not found" });
  return target(req, res);
}
