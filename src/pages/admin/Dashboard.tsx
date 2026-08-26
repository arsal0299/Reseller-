import { Link } from "react-router-dom";

const cards = [
  { to: "/admin/settings", title: "Settings", desc: "API key, branding" },
  { to: "/admin/catalog", title: "Number Catalog", desc: "Pricing & availability" },
  { to: "/admin/smm-catalog", title: "SMM Catalog", desc: "Pricing & availability" },
  { to: "/admin/orders", title: "Orders", desc: "All number requests" },
  { to: "/admin/smm-orders", title: "SMM Orders", desc: "All SMM orders" },
  { to: "/admin/users", title: "Users", desc: "Balances, bans, adjustments" },
  { to: "/admin/announcements", title: "Announcements", desc: "Customer-facing notices" },
  { to: "/admin/wallet", title: "Wallet", desc: "Reseller balance on Temp-Numb" },
];

export default function Dashboard() {
  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Admin Dashboard</h1>
      <div className="grid grid-cols-2 gap-4">
        {cards.map((c) => (
          <Link key={c.to} to={c.to} className="bg-white/5 border border-white/10 rounded-2xl p-5 hover:border-indigo-500">
            <div className="font-semibold mb-1">{c.title}</div>
            <div className="text-sm text-gray-400">{c.desc}</div>
          </Link>
        ))}
      </div>
    </div>
  );
}
