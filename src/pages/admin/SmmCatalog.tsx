import { useEffect, useState } from "react";
import { api } from "../../lib/api";

interface LocalItem {
  id: string;
  provider_service_id: string;
  display_name: string;
  wholesale_rate_per_1000: number;
  retail_rate_per_1000: number;
  min_quantity: number;
  max_quantity: number;
  is_enabled: boolean;
}

export default function SmmCatalog() {
  const [local, setLocal] = useState<LocalItem[]>([]);
  const [provider, setProvider] = useState<any[]>([]);
  const [providerError, setProviderError] = useState("");
  const [error, setError] = useState("");

  async function load() {
    try {
      const data = await api.get<any>("/admin/smm-catalog");
      setLocal(data.local || []);
      setProvider(data.provider || []);
      setProviderError(data.providerError || "");
    } catch (e: any) {
      setError(e.message);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function updateLocal(item: LocalItem, patch: Partial<LocalItem>) {
    const updated = { ...item, ...patch };
    setLocal((prev) => prev.map((l) => (l.id === item.id ? updated : l)));
    await api.post("/admin/smm-catalog", {
      id: item.id,
      display_name: updated.display_name,
      retail_rate_per_1000: updated.retail_rate_per_1000,
      min_quantity: updated.min_quantity,
      max_quantity: updated.max_quantity,
      is_enabled: updated.is_enabled,
    });
  }

  async function addFromProvider(p: any) {
    const rate = prompt(`Retail rate per 1000 for ${p.name || p.service_id}? Wholesale is ${p.rate ?? "unknown"}`);
    if (!rate) return;
    await api.post("/admin/smm-catalog", {
      provider_service_id: String(p.id ?? p.service_id),
      display_name: p.name || String(p.id ?? p.service_id),
      category: p.category,
      wholesale_rate_per_1000: p.rate || 0,
      retail_rate_per_1000: Number(rate),
      min_quantity: p.min || 1,
      max_quantity: p.max || 10000,
      is_enabled: true,
    });
    load();
  }

  async function remove(id: string) {
    if (!confirm("Remove this service?")) return;
    await api.del(`/admin/smm-catalog?id=${id}`);
    load();
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">SMM Catalog</h1>
      {error && <div className="mb-4 text-sm text-red-400">{error}</div>}

      <h2 className="font-semibold mb-2">Your catalog</h2>
      <div className="grid gap-2 mb-8">
        {local.map((item) => (
          <div key={item.id} className="bg-white/5 border border-white/10 rounded-xl p-3 flex flex-wrap items-center gap-3">
            <input className="bg-white/10 border border-white/10 rounded px-2 py-1 text-sm flex-1 min-w-[140px]" value={item.display_name} onChange={(e) => updateLocal(item, { display_name: e.target.value })} />
            <span className="text-xs text-gray-500">cost ${Number(item.wholesale_rate_per_1000).toFixed(2)}/1k</span>
            <input type="number" step="0.01" className="bg-white/10 border border-white/10 rounded px-2 py-1 text-sm w-24" value={item.retail_rate_per_1000} onChange={(e) => updateLocal(item, { retail_rate_per_1000: Number(e.target.value) })} />
            <input type="number" className="bg-white/10 border border-white/10 rounded px-2 py-1 text-sm w-20" value={item.min_quantity} onChange={(e) => updateLocal(item, { min_quantity: Number(e.target.value) })} title="Min qty" />
            <input type="number" className="bg-white/10 border border-white/10 rounded px-2 py-1 text-sm w-24" value={item.max_quantity} onChange={(e) => updateLocal(item, { max_quantity: Number(e.target.value) })} title="Max qty" />
            <label className="flex items-center gap-1 text-xs">
              <input type="checkbox" checked={item.is_enabled} onChange={(e) => updateLocal(item, { is_enabled: e.target.checked })} />
              Enabled
            </label>
            <button onClick={() => remove(item.id)} className="text-xs text-red-400 hover:text-red-300">Remove</button>
          </div>
        ))}
        {local.length === 0 && <div className="text-gray-400 text-sm">Nothing in your SMM catalog yet.</div>}
      </div>

      <h2 className="font-semibold mb-2">Available from Temp-Numb</h2>
      {providerError && <div className="text-sm text-yellow-400 mb-2">{providerError}</div>}
      <div className="grid gap-2">
        {provider.map((p, i) => (
          <div key={i} className="bg-white/5 border border-white/10 rounded-xl p-3 flex items-center justify-between text-sm">
            <span>{p.name || p.service_id}</span>
            <button onClick={() => addFromProvider(p)} className="px-3 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold">Add to catalog</button>
          </div>
        ))}
        {provider.length === 0 && !providerError && <div className="text-gray-400 text-sm">No provider data yet.</div>}
      </div>
    </div>
  );
}
