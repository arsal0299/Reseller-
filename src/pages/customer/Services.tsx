import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../../lib/api";
import { useAuth } from "../../context/AuthContext";

interface Service {
  id: string;
  provider_service: string;
  provider_country: string;
  display_name: string;
  retail_price: number;
}

export default function Services() {
  const { refresh } = useAuth();
  const navigate = useNavigate();
  const [services, setServices] = useState<Service[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [maintenance, setMaintenance] = useState(false);

  useEffect(() => {
    api.get<Service[]>("/catalog").then(setServices).catch((e) => setError(e.message));
  }, []);

  async function order(serviceId: string) {
    setError("");
    setMaintenance(false);
    setBusyId(serviceId);
    try {
      const result = await api.post<{ orderId: string }>("/orders", { serviceCatalogId: serviceId });
      await refresh();
      navigate(`/app/history?highlight=${result.orderId}`);
    } catch (e: any) {
      if (e.maintenance) {
        setMaintenance(true);
      } else {
        setError(e.message);
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">Buy a Number</h1>
      {maintenance && (
        <div className="mb-4 bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-4 text-sm text-yellow-300">
          🛠️ This service is temporarily under maintenance. Please try again later.
        </div>
      )}
      {error && <div className="mb-4 text-sm text-red-400">{error}</div>}
      <div className="grid gap-3">
        {services.map((s) => (
          <div key={s.id} className="flex items-center justify-between bg-white/5 border border-white/10 rounded-xl px-4 py-3">
            <div>
              <div className="font-semibold">{s.display_name}</div>
              <div className="text-xs text-gray-400">{s.provider_service} · {s.provider_country}</div>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-emerald-400 font-semibold">${Number(s.retail_price).toFixed(2)}</span>
              <button
                disabled={busyId === s.id}
                onClick={() => order(s.id)}
                className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold disabled:opacity-50"
              >
                {busyId === s.id ? "Requesting..." : "Buy"}
              </button>
            </div>
          </div>
        ))}
        {services.length === 0 && !error && <div className="text-gray-400">No services available yet.</div>}
      </div>
    </div>
  );
}
