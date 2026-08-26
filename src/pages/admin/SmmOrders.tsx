import { useEffect, useState } from "react";
import { api } from "../../lib/api";

export default function SmmOrders() {
  const [orders, setOrders] = useState<any[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get<any[]>("/admin/smm-orders").then(setOrders).catch((e) => setError(e.message));
  }, []);

  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">SMM Orders</h1>
      {error && <div className="mb-4 text-sm text-red-400">{error}</div>}
      <div className="grid gap-2">
        {orders.map((o) => (
          <div key={o.id} className="bg-white/5 border border-white/10 rounded-xl p-3 text-sm">
            <div className="flex justify-between">
              <span className="font-semibold">{o.smm_catalog?.display_name}</span>
              <span className="text-xs uppercase px-2 py-0.5 rounded bg-white/10">{o.status}</span>
            </div>
            <div className="text-gray-400 text-xs">{o.customers?.email} · qty {o.quantity} · {new Date(o.created_at).toLocaleString()}</div>
            <div className="text-xs truncate">{o.link}</div>
          </div>
        ))}
        {orders.length === 0 && <div className="text-gray-400 text-sm">No SMM orders yet.</div>}
      </div>
    </div>
  );
}
