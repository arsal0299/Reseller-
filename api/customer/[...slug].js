// Same pattern as api/admin/[...slug].js - one function for every
// /api/customer/* route to stay well under Vercel's Hobby-plan
// serverless function limit.
import changePassword from "./_handlers/change-password.js";
import forgotPassword from "./_handlers/forgot-password.js";
import login from "./_handlers/login.js";
import logout from "./_handlers/logout.js";
import me from "./_handlers/me.js";
import register from "./_handlers/register.js";
import resetPassword from "./_handlers/reset-password.js";
import updateProfile from "./_handlers/update-profile.js";

const routes = {
  "change-password": changePassword,
  "forgot-password": forgotPassword,
  login,
  logout,
  me,
  register,
  "reset-password": resetPassword,
  "update-profile": updateProfile,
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
