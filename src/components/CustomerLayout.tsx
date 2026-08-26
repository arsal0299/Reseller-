import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import AnnouncementBar from "./AnnouncementBar";
import Footer from "./Footer";

const links = [
  { to: "/app", label: "Dashboard", end: true },
  { to: "/app/services", label: "Buy Numbers" },
  { to: "/app/smm", label: "SMM Panel" },
  { to: "/app/history", label: "History" },
  { to: "/app/wallet", label: "Wallet" },
  { to: "/app/profile", label: "Profile" },
];

export default function CustomerLayout() {
  const { customer, logout } = useAuth();

  return (
    <div className="min-h-screen bg-[#0b0e14] text-gray-100 flex flex-col">
      <AnnouncementBar />
      <header className="flex items-center justify-between px-6 py-4 border-b border-white/10">
        <div className="font-bold text-lg">Reseller Panel</div>
        <div className="flex items-center gap-4 text-sm">
          <span className="text-gray-400">Balance: <span className="text-emerald-400 font-semibold">${Number(customer?.wallet_balance ?? 0).toFixed(2)}</span></span>
          <button onClick={logout} className="text-gray-400 hover:text-white">Logout</button>
        </div>
      </header>
      <nav className="flex gap-4 px-6 py-3 border-b border-white/10 text-sm overflow-x-auto">
        {links.map((l) => (
          <NavLink
            key={l.to}
            to={l.to}
            end={l.end}
            className={({ isActive }) => `whitespace-nowrap px-3 py-1.5 rounded-lg ${isActive ? "bg-indigo-600 text-white" : "text-gray-400 hover:text-white"}`}
          >
            {l.label}
          </NavLink>
        ))}
      </nav>
      <main className="p-6 max-w-4xl mx-auto flex-1 w-full">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
