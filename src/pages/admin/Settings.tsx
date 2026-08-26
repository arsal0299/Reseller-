import { useEffect, useState } from "react";
import { api } from "../../lib/api";

export default function Settings() {
  const [siteName, setSiteName] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [color, setColor] = useState("#6366f1");
  const [apiKey, setApiKey] = useState("");
  const [configured, setConfigured] = useState(false);
  const [lastFour, setLastFour] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get<any>("/admin/settings").then((data) => {
      setSiteName(data.site_name || "");
      setLogoUrl(data.logo_url || "");
      setColor(data.primary_color || "#6366f1");
      setConfigured(!!data.configured);
      setLastFour(data.api_key_last4 || "");
    });
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setMessage("");
    setBusy(true);
    try {
      await api.post("/admin/settings", {
        site_name: siteName,
        logo_url: logoUrl,
        primary_color: color,
        api_key: apiKey || undefined,
      });
      setMessage("Saved.");
      setApiKey("");
      setConfigured(true);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">Settings</h1>
      {error && <div className="mb-4 text-sm text-red-400">{error}</div>}
      {message && <div className="mb-4 text-sm text-emerald-400">{message}</div>}

      <form onSubmit={submit} className="bg-white/5 border border-white/10 rounded-2xl p-6 flex flex-col gap-4">
        <div>
          <label className="text-sm text-gray-400 block mb-1">Site name</label>
          <input className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/10" value={siteName} onChange={(e) => setSiteName(e.target.value)} />
        </div>
        <div>
          <label className="text-sm text-gray-400 block mb-1">Logo URL</label>
          <input className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/10" value={logoUrl} onChange={(e) => setLogoUrl(e.target.value)} />
        </div>
        <div>
          <label className="text-sm text-gray-400 block mb-1">Primary color</label>
          <input type="color" className="w-20 h-10 bg-transparent" value={color} onChange={(e) => setColor(e.target.value)} />
        </div>
        <div>
          <label className="text-sm text-gray-400 block mb-1">
            Temp-Numb API key {configured && <span className="text-emerald-400">(configured, ends in {lastFour})</span>}
          </label>
          <input
            className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/10 font-mono text-sm"
            placeholder={configured ? "Leave blank to keep current key" : "nma_live_..."}
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
          />
          <p className="text-xs text-gray-500 mt-1">
            Stored encrypted, server-side only. Never sent to any browser after this save.
          </p>
        </div>
        <button disabled={busy} className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 font-semibold disabled:opacity-50 self-start">
          {busy ? "Saving..." : "Save settings"}
        </button>
      </form>
    </div>
  );
}
