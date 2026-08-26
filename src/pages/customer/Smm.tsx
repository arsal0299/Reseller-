import { useEffect, useState } from "react";
import { api } from "../../lib/api";
import { useAuth } from "../../context/AuthContext";

interface SmmService {
  id: string;
  display_name: string;
  category: string | null;
  retail_rate_per_1000: number;
  min_quantity: number;
  max_quantity: number;
}

interface SmmOrder {
  id: string;
  link: string;
  quantity: number;
  status: string;
  retail_price_charged: number;
  created_at: string;
  smm_catalog: { display_name: string } | null;
}

export default function Smm() {
  const { refresh } = useAuth();
  const [services, setServices] = useState<SmmService[]>([]);
  const [orders, setOrders] = useState<SmmOrder[]>([]);
  const [selected, setSelected] = useState<SmmService | null>(null);
  const [link, setLink] = useState("");
  const [quantity, setQuantity] = useState(1000);
  const [error, setError] = useState("");
  const [maintenance, setMaintenance] = useState(false);
  const [busy, setBusy] = useState(false);

  async function load() {
    const [s, o] = await Promise.all([
      api.get<SmmService[]>("/smm-catalog"),
      api.get<SmmOrder[]>("/smm-orders"),
    ]);
    setServices(s);
    setOrders(o);
  }

  useEffect(() => {
    load().catch((e) => setError(e.message));
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;
    setError("");
    setMaintenance(false);
    setBusy(true);
    try {
      await api.post("/smm-orders", { smmCatalogId: selected.id, link, quantity });
      setSelected(null);
      setLink("");
      await load();
      await refresh();
    } catch (err: any) {
      if (err.maintenance) {
        setMaintenance(true);
      } else {
        setError(err.message);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">SMM Panel</h1>
      {maintenance && (
        <div className="mb-4 bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-4 text-sm text-yellow-300">
          🛠️ This service is temporarily under maintenance. Please try again later.
        </div>
      )}
      {error && <div className="mb-4 text-sm text-red-400">{error}</div>}

      {selected ? (
        <form onSubmit={submit} className="bg-white/5 border border-white/10 rounded-xl p-4 mb-6">
          <div className="font-semibold mb-3">{selected.display_name}</div>
          <input className="w-full mb-3 px-3 py-2 rounded-lg bg-white/10 border border-white/10" placeholder="Link (e.g. post/profile URL)" value={link} onChange={(e) => setLink(e.target.value)} required />
          <input
            type="number"
            className="w-full mb-3 px-3 py-2 rounded-lg bg-white/10 border border-white/10"
            value={quantity}
            min={selected.min_quantity}
            max={selected.max_quantity}
            onChange={(e) => setQuantity(Number(e.target.value))}
          />
          <div className="text-sm text-gray-400 mb-3">
            Est. cost: ${((selected.retail_rate_per_1000 / 1000) * quantity).toFixed(2)} · Min {selected.min_quantity} / Max {selected.max_quantity}
          </div>
          <div className="flex gap-2">
            <button disabled={busy} type="submit" className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 font-semibold disabled:opacity-50">
              {busy ? "Placing..." : "Place order"}
            </button>
            <button type="button" onClick={() => setSelected(null)} className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20">Cancel</button>
          </div>
        </form>
      ) : (
        <div className="grid gap-3 mb-6">
          {services.map((s) => (
            <div key={s.id} className="flex items-center justify-between bg-white/5 border border-white/10 rounded-xl px-4 py-3">
              <div>
                <div className="font-semibold">{s.display_name}</div>
                {s.category && <div className="text-xs text-gray-400">{s.category}</div>}
              </div>
              <div className="flex items-center gap-3">
                <span className="text-emerald-400 font-semibold">${Number(s.retail_rate_per_1000).toFixed(2)}/1k</span>
                <button onClick={() => { setSelected(s); setQuantity(s.min_quantity); }} className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold">Order</button>
              </div>
            </div>
          ))}
          {services.length === 0 && <div className="text-gray-400">No SMM services available yet.</div>}
        </div>
      )}

      <h2 className="text-lg font-bold mb-3">Recent SMM Orders</h2>
      <div className="grid gap-2">
        {orders.map((o) => (
          <div key={o.id} className="bg-white/5 border border-white/10 rounded-xl p-3 text-sm">
            <div className="flex justify-between">
              <span className="font-semibold">{o.smm_catalog?.display_name}</span>
              <span className="text-xs uppercase px-2 py-0.5 rounded bg-white/10">{o.status}</span>
            </div>
            <div className="text-gray-400 text-xs truncate">{o.link} · qty {o.quantity}</div>
          </div>
        ))}
        {orders.length === 0 && <div className="text-gray-400 text-sm">No SMM orders yet.</div>}
      </div>
    </div>
  );
}
