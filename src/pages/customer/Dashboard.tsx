import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

export default function Dashboard() {
  const { customer } = useAuth();
  return (
    <div>
      <h1 className="text-2xl font-bold mb-1">Welcome{customer?.display_name ? `, ${customer.display_name}` : ""}</h1>
      <p className="text-gray-400 mb-6">{customer?.email}</p>

      <div className="bg-white/5 border border-white/10 rounded-2xl p-6 mb-6">
        <div className="text-sm text-gray-400">Wallet balance</div>
        <div className="text-3xl font-bold text-emerald-400">${Number(customer?.wallet_balance ?? 0).toFixed(2)}</div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Link to="/app/services" className="bg-white/5 border border-white/10 rounded-2xl p-6 hover:border-indigo-500">
          <div className="font-semibold mb-1">Buy a Number</div>
          <div className="text-sm text-gray-400">Get an OTP-ready virtual number</div>
        </Link>
        <Link to="/app/smm" className="bg-white/5 border border-white/10 rounded-2xl p-6 hover:border-indigo-500">
          <div className="font-semibold mb-1">SMM Panel</div>
          <div className="text-sm text-gray-400">Order social media services</div>
        </Link>
      </div>
    </div>
  );
}
