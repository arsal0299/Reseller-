import { useEffect, useState } from "react";
import { api } from "../../lib/api";

export default function Wallet() {
  const [balance, setBalance] = useState<number | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function load() {
    const data = await api.get<any>("/admin/wallet");
    setBalance(data.balance);
    setLastSyncedAt(data.lastSyncedAt);
  }

  useEffect(() => {
    load();
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setMessage("");
    try {
      await api.post("/admin/wallet", { balance: Number(input) });
      setMessage("Updated.");
      setInput("");
      load();
    } catch (err: any) {
      setError(err.message);
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">Reseller Wallet (Temp-Numb)</h1>
      <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-4 mb-6 text-sm text-yellow-300">
        Temp-Numb's public API doesn't currently expose a "my balance" endpoint,
        so this figure is manually synced rather than live. Check your balance
        on the Temp-Numb dashboard and update it here.
      </div>

      <div className="bg-white/5 border border-white/10 rounded-2xl p-6 mb-6">
        <div className="text-sm text-gray-400">Last known balance</div>
        <div className="text-3xl font-bold text-emerald-400">{balance != null ? `$${Number(balance).toFixed(2)}` : "Not set"}</div>
        {lastSyncedAt && <div className="text-xs text-gray-500 mt-1">Synced {new Date(lastSyncedAt).toLocaleString()}</div>}
      </div>

      {error && <div className="mb-3 text-sm text-red-400">{error}</div>}
      {message && <div className="mb-3 text-sm text-emerald-400">{message}</div>}
      <form onSubmit={submit} className="flex gap-2">
        <input type="number" step="0.01" className="flex-1 px-3 py-2 rounded-lg bg-white/10 border border-white/10" placeholder="Current balance" value={input} onChange={(e) => setInput(e.target.value)} />
        <button className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 font-semibold">Update</button>
      </form>
    </div>
  );
}
