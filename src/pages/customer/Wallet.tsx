import { useState } from "react";
import { api } from "../../lib/api";
import { useAuth } from "../../context/AuthContext";

export default function Wallet() {
  const { customer } = useAuth();
  const [amount, setAmount] = useState(10);
  const [note, setNote] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setMessage("");
    setBusy(true);
    try {
      const res = await api.post<{ message: string }>("/wallet-topup", { amount, note });
      setMessage(res.message);
      setNote("");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">Wallet</h1>
      <div className="bg-white/5 border border-white/10 rounded-2xl p-6 mb-6">
        <div className="text-sm text-gray-400">Current balance</div>
        <div className="text-3xl font-bold text-emerald-400">${Number(customer?.wallet_balance ?? 0).toFixed(2)}</div>
      </div>

      <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
        <h2 className="font-semibold mb-3">Request a top-up</h2>
        <p className="text-sm text-gray-400 mb-4">
          Submit the amount you've sent (bank transfer / your preferred method) and a note.
          The admin will confirm and credit your balance.
        </p>
        {error && <div className="mb-3 text-sm text-red-400">{error}</div>}
        {message && <div className="mb-3 text-sm text-emerald-400">{message}</div>}
        <form onSubmit={submit} className="flex flex-col gap-3">
          <input type="number" min={1} step="0.01" className="px-3 py-2 rounded-lg bg-white/10 border border-white/10" value={amount} onChange={(e) => setAmount(Number(e.target.value))} />
          <input placeholder="Note (e.g. transaction ref)" className="px-3 py-2 rounded-lg bg-white/10 border border-white/10" value={note} onChange={(e) => setNote(e.target.value)} />
          <button disabled={busy} className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 font-semibold disabled:opacity-50">
            {busy ? "Submitting..." : "Submit request"}
          </button>
        </form>
      </div>
    </div>
  );
}
