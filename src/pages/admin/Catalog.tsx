import { useEffect, useState } from "react";
import { api } from "../../lib/api";

interface LocalItem {
  id: string;
  server: string;
  provider_service: string;
  provider_country: string | null;
  provider_country_id: number | null;
  display_name: string;
  wholesale_price: number;
  retail_price: number;
  is_enabled: boolean;
}

interface ProviderService {
  code: string;
  name: string;
}

interface ProviderCountry {
  code?: string;
  name: string;
  countryId?: number; // present only for server 4
  price?: number;
}

const SERVERS = [
  { value: "1", label: "Server 1" },
  { value: "2", label: "Server 2" },
  { value: "3", label: "Server 3" },
  { value: "4", label: "Server 4 (MRF SMS)" },
];

export default function Catalog() {
  const [server, setServer] = useState("1");
  const [local, setLocal] = useState<LocalItem[]>([]);
  const [providerServices, setProviderServices] = useState<ProviderService[]>([]);
  const [providerCountries, setProviderCountries] = useState<ProviderCountry[]>([]);
  const [selectedService, setSelectedService] = useState<string>("");
  const [providerError, setProviderError] = useState("");
  const [error, setError] = useState("");

  async function load(svc?: string) {
    setError("");
    try {
      const qs = new URLSearchParams({ server });
      if (svc) qs.set("service", svc);
      const data = await api.get<any>(`/admin/catalog?${qs.toString()}`);
      setLocal(data.local || []);
      setProviderServices(data.provider || []);
      setProviderCountries(data.providerCountries || []);
      setProviderError(data.providerError || "");
    } catch (e: any) {
      setError(e.message);
    }
  }

  useEffect(() => {
    setSelectedService("");
    setProviderCountries([]);
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [server]);

  async function updateLocal(item: LocalItem, patch: Partial<LocalItem>) {
    const updated = { ...item, ...patch };
    setLocal((prev) => prev.map((l) => (l.id === item.id ? updated : l)));
    await api.post("/admin/catalog", { id: item.id, display_name: updated.display_name, retail_price: updated.retail_price, is_enabled: updated.is_enabled });
  }

  async function addCountry(c: ProviderCountry) {
    const retail = prompt(`Retail price for ${selectedService} - ${c.name}? ${c.price != null ? `Wholesale is ${c.price}` : ""}`);
    if (!retail) return;
    await api.post("/admin/catalog", {
      server,
      provider_service: selectedService,
      provider_country: c.code || null,
      provider_country_id: c.countryId ?? null,
      display_name: `${selectedService} - ${c.name}`,
      wholesale_price: c.price || 0,
      retail_price: Number(retail),
      is_enabled: true,
    });
    load(selectedService);
  }

  async function remove(id: string) {
    if (!confirm("Remove this service from your catalog?")) return;
    await api.del(`/admin/catalog?id=${id}`);
    load(selectedService);
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">Number Catalog</h1>
      {error && <div className="mb-4 text-sm text-red-400">{error}</div>}

      <div className="flex gap-2 mb-6">
        {SERVERS.map((s) => (
          <button
            key={s.value}
            onClick={() => setServer(s.value)}
            className={`px-3 py-1.5 rounded-lg text-sm ${server === s.value ? "bg-indigo-600 text-white" : "bg-white/10 text-gray-400 hover:text-white"}`}
          >
            {s.label}
          </button>
        ))}
      </div>

      <h2 className="font-semibold mb-2">Your catalog (all servers)</h2>
      <div className="grid gap-2 mb-8">
        {local.map((item) => (
          <div key={item.id} className="bg-white/5 border border-white/10 rounded-xl p-3 flex flex-wrap items-center gap-3">
            <span className="text-xs px-2 py-0.5 rounded bg-indigo-600/30 text-indigo-300">S{item.server}</span>
            <input
              className="bg-white/10 border border-white/10 rounded px-2 py-1 text-sm flex-1 min-w-[140px]"
              value={item.display_name}
              onChange={(e) => updateLocal(item, { display_name: e.target.value })}
            />
            <span className="text-xs text-gray-500">
              {item.provider_service} · {item.provider_country || `countryId ${item.provider_country_id}`}
            </span>
            <span className="text-xs text-gray-500">cost ${Number(item.wholesale_price).toFixed(2)}</span>
            <input
              type="number"
              step="0.01"
              className="bg-white/10 border border-white/10 rounded px-2 py-1 text-sm w-24"
              value={item.retail_price}
              onChange={(e) => updateLocal(item, { retail_price: Number(e.target.value) })}
            />
            <label className="flex items-center gap-1 text-xs">
              <input type="checkbox" checked={item.is_enabled} onChange={(e) => updateLocal(item, { is_enabled: e.target.checked })} />
              Enabled
            </label>
            <button onClick={() => remove(item.id)} className="text-xs text-red-400 hover:text-red-300">Remove</button>
          </div>
        ))}
        {local.length === 0 && <div className="text-gray-400 text-sm">Nothing in your catalog yet.</div>}
      </div>

      <h2 className="font-semibold mb-2">Step 1 — pick a service on {SERVERS.find((s) => s.value === server)?.label}</h2>
      {providerError && <div className="text-sm text-yellow-400 mb-2">{providerError}</div>}
      <div className="grid gap-2 mb-6">
        {providerServices.map((s, i) => (
          <button
            key={i}
            onClick={() => { setSelectedService(s.code); load(s.code); }}
            className={`text-left bg-white/5 border rounded-xl p-3 text-sm hover:border-indigo-500 ${selectedService === s.code ? "border-indigo-500" : "border-white/10"}`}
          >
            {s.name} <span className="text-gray-500">({s.code})</span>
          </button>
        ))}
        {providerServices.length === 0 && !providerError && <div className="text-gray-400 text-sm">No services returned for this server.</div>}
      </div>

      {selectedService && (
        <>
          <h2 className="font-semibold mb-2">Step 2 — pick a country for "{selectedService}"</h2>
          <div className="grid gap-2">
            {providerCountries.map((c, i) => (
              <div key={i} className="bg-white/5 border border-white/10 rounded-xl p-3 flex items-center justify-between text-sm">
                <span>{c.name} {c.code ? `(${c.code})` : ""} {c.price != null && <span className="text-gray-500">cost ${c.price}</span>}</span>
                <button onClick={() => addCountry(c)} className="px-3 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold">Add to catalog</button>
              </div>
            ))}
            {providerCountries.length === 0 && <div className="text-gray-400 text-sm">No countries found for this service on this server.</div>}
          </div>
        </>
      )}
    </div>
  );
}
