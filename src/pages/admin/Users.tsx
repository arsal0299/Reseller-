import { useEffect, useState } from "react";
import { api } from "../../lib/api";

interface Customer {
  id: string;
  email: string;
  display_name: string | null;
  wallet_balance: number;
  is_banned: boolean;
  created_at: string;
}

export default function Users() {
  const [users, setUsers] = useState<Customer[]>([]);
  const [error, setError] = useState("");

  async function load() {
    try {
      const data = await api.get<Customer[]>("/admin/users");
      setUsers(data);
    } catch (e: any) {
      setError(e.message);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function toggleBan(u: Customer) {
    await api.post("/admin/users", { action: u.is_banned ? "unban" : "ban", customer_id: u.id });
    load();
  }

  async function adjust(u: Customer) {
    const amount = prompt(`Adjust balance for ${u.email} by how much? (negative to deduct)`);
    if (!amount) return;
    await api.post("/admin/users", { action: "adjust_balance", customer_id: u.id, amount: Number(amount), note: "Manual admin adjustment" });
    load();
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">Users</h1>
      {error && <div className="mb-4 text-sm text-red-400">{error}</div>}
      <div className="grid gap-2">
        {users.map((u) => (
          <div key={u.id} className="bg-white/5 border border-white/10 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3 text-sm">
            <div>
              <div className="font-semibold">{u.display_name || u.email}</div>
              <div className="text-xs text-gray-400">{u.email} · joined {new Date(u.created_at).toLocaleDateString()}</div>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-emerald-400 font-semibold">${Number(u.wallet_balance).toFixed(2)}</span>
              {u.is_banned && <span className="text-xs text-red-400 uppercase">Banned</span>}
              <button onClick={() => adjust(u)} className="px-3 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-xs">Adjust balance</button>
              <button onClick={() => toggleBan(u)} className={`px-3 py-1 rounded-lg text-xs ${u.is_banned ? "bg-emerald-600 hover:bg-emerald-500" : "bg-red-600 hover:bg-red-500"}`}>
                {u.is_banned ? "Unban" : "Ban"}
              </button>
            </div>
          </div>
        ))}
        {users.length === 0 && <div className="text-gray-400 text-sm">No customers yet.</div>}
      </div>
    </div>
  );
}
