import { NavLink, Outlet, Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { useAdminAuth } from "../context/AdminAuthContext";
import { api } from "../lib/api";

const links = [
  { to: "/admin", label: "Dashboard", end: true },
  { to: "/admin/settings", label: "Settings" },
  { to: "/admin/catalog", label: "Number Catalog" },
  { to: "/admin/smm-catalog", label: "SMM Catalog" },
  { to: "/admin/orders", label: "Orders" },
  { to: "/admin/smm-orders", label: "SMM Orders" },
  { to: "/admin/users", label: "Users" },
  { to: "/admin/announcements", label: "Announcements" },
  { to: "/admin/wallet", label: "Wallet" },
  { to: "/admin/security", label: "Security" },
];

export default function AdminLayout() {
  const { logout } = useAdminAuth();
  const [lowBalance, setLowBalance] = useState(false);

  useEffect(() => {
    api.get<{ lowBalance: boolean }>("/admin/alerts").then((d) => setLowBalance(d.lowBalance)).catch(() => {});
  }, []);

  return (
    <div className="min-h-screen bg-[#0b0e14] text-gray-100 flex flex-col">
      {lowBalance && (
        <div className="bg-red-600 text-white text-sm px-4 py-2 flex items-center justify-between">
          <span>⚠️ A customer order just failed because your Temp-Numb wallet balance looks insufficient. Customers are seeing a "site under maintenance" message instead of the real reason.</span>
          <Link to="/admin/wallet" className="underline font-semibold whitespace-nowrap ml-4">Top up &amp; clear</Link>
        </div>
      )}
      <div className="flex flex-1">
        <aside className="w-56 border-r border-white/10 p-4 flex flex-col">
          <div className="font-bold text-lg mb-6">Admin</div>
          <nav className="flex flex-col gap-1 text-sm flex-1">
            {links.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.end}
                className={({ isActive }) => `px-3 py-2 rounded-lg ${isActive ? "bg-indigo-600 text-white" : "text-gray-400 hover:text-white"}`}
              >
                {l.label}
              </NavLink>
            ))}
          </nav>
          <button onClick={logout} className="text-gray-400 hover:text-white text-sm text-left px-3 py-2">Logout</button>
        </aside>
        <main className="flex-1 p-6 max-w-3xl">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
