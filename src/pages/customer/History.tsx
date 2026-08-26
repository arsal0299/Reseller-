import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "../../lib/api";
import { useAuth } from "../../context/AuthContext";

interface Order {
  id: string;
  phone_number: string | null;
  status: string;
  otp_code: string | null;
  retail_price_charged: number;
  created_at: string;
  service_catalog: { display_name: string } | null;
}

export default function History() {
  const { refresh } = useAuth();
  const [params] = useSearchParams();
  const highlight = params.get("highlight");
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  async function load() {
    try {
      const data = await api.get<Order[]>("/orders");
      setOrders(data);
    } catch (e: any) {
      setError(e.message);
    }
  }

  useEffect(() => {
    load();
    const interval = setInterval(load, 5000); // poll for OTP updates
    return () => clearInterval(interval);
  }, []);

  async function checkOtp(id: string) {
    setBusyId(id);
    try {
      await api.get(`/orders-otp?id=${id}`);
      await load();
    } finally {
      setBusyId(null);
    }
  }

  async function release(id: string) {
    setBusyId(id);
    try {
      await api.post("/orders-release", { id });
      await load();
      await refresh();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">Order History</h1>
      {error && <div className="mb-4 text-sm text-red-400">{error}</div>}
      <div className="grid gap-3">
        {orders.map((o) => (
          <div key={o.id} className={`bg-white/5 border rounded-xl p-4 ${highlight === o.id ? "border-indigo-500" : "border-white/10"}`}>
            <div className="flex justify-between items-start mb-2">
              <div>
                <div className="font-semibold">{o.service_catalog?.display_name || "Number"}</div>
                <div className="text-xs text-gray-400">{new Date(o.created_at).toLocaleString()}</div>
              </div>
              <span className="text-xs uppercase px-2 py-1 rounded bg-white/10">{o.status}</span>
            </div>
            {o.phone_number && <div className="text-sm mb-1">Number: <span className="font-mono">{o.phone_number}</span></div>}
            {o.otp_code ? (
              <div className="text-sm text-emerald-400 font-semibold">OTP: {o.otp_code}</div>
            ) : ["pending", "active"].includes(o.status) ? (
              <div className="flex gap-2 mt-2">
                <button disabled={busyId === o.id} onClick={() => checkOtp(o.id)} className="text-xs px-3 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50">
                  Check OTP
                </button>
                <button disabled={busyId === o.id} onClick={() => release(o.id)} className="text-xs px-3 py-1 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-50">
                  Release & refund
                </button>
              </div>
            ) : null}
            <div className="text-xs text-gray-500 mt-2">Charged ${Number(o.retail_price_charged).toFixed(2)}</div>
          </div>
        ))}
        {orders.length === 0 && <div className="text-gray-400">No orders yet.</div>}
      </div>
    </div>
  );
}
