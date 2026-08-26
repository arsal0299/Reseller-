import { useEffect, useState } from "react";
import { api } from "../../lib/api";

export default function Orders() {
  const [orders, setOrders] = useState<any[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get<any[]>("/admin/orders").then(setOrders).catch((e) => setError(e.message));
  }, []);

  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">Number Orders</h1>
      {error && <div className="mb-4 text-sm text-red-400">{error}</div>}
      <div className="grid gap-2">
        {orders.map((o) => (
          <div key={o.id} className="bg-white/5 border border-white/10 rounded-xl p-3 text-sm">
            <div className="flex justify-between">
              <span className="font-semibold">{o.service_catalog?.display_name || "Number"}</span>
              <span className="text-xs uppercase px-2 py-0.5 rounded bg-white/10">{o.status}</span>
            </div>
            <div className="text-gray-400 text-xs">{o.customers?.email} · {new Date(o.created_at).toLocaleString()}</div>
            {o.phone_number && <div className="font-mono text-xs mt-1">{o.phone_number}</div>}
            {o.otp_code && <div className="text-emerald-400 text-xs">OTP: {o.otp_code}</div>}
          </div>
        ))}
        {orders.length === 0 && <div className="text-gray-400 text-sm">No orders yet.</div>}
      </div>
    </div>
  );
}
