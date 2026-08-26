import { useEffect, useState } from "react";
import { api } from "../../lib/api";

interface Announcement {
  id: string;
  message: string;
  is_active: boolean;
  created_at: string;
}

export default function Announcements() {
  const [items, setItems] = useState<Announcement[]>([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function load() {
    try {
      const data = await api.get<Announcement[]>("/admin/announcements");
      setItems(data);
    } catch (e: any) {
      setError(e.message);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (!message.trim()) return;
    await api.post("/admin/announcements", { message, is_active: true });
    setMessage("");
    load();
  }

  async function toggle(a: Announcement) {
    await api.post("/admin/announcements", { id: a.id, message: a.message, is_active: !a.is_active });
    load();
  }

  async function remove(id: string) {
    if (!confirm("Delete this announcement?")) return;
    await api.del(`/admin/announcements?id=${id}`);
    load();
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">Announcements</h1>
      {error && <div className="mb-4 text-sm text-red-400">{error}</div>}

      <form onSubmit={create} className="flex gap-2 mb-6">
        <input className="flex-1 px-3 py-2 rounded-lg bg-white/10 border border-white/10" placeholder="e.g. Server 2 numbers restocked" value={message} onChange={(e) => setMessage(e.target.value)} />
        <button className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 font-semibold">Add</button>
      </form>

      <div className="grid gap-2">
        {items.map((a) => (
          <div key={a.id} className="bg-white/5 border border-white/10 rounded-xl p-3 flex items-center justify-between gap-3 text-sm">
            <span className={a.is_active ? "" : "text-gray-500 line-through"}>{a.message}</span>
            <div className="flex gap-2 shrink-0">
              <button onClick={() => toggle(a)} className="px-3 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-xs">
                {a.is_active ? "Deactivate" : "Activate"}
              </button>
              <button onClick={() => remove(a.id)} className="px-3 py-1 rounded-lg bg-red-600 hover:bg-red-500 text-xs">Delete</button>
            </div>
          </div>
        ))}
        {items.length === 0 && <div className="text-gray-400 text-sm">No announcements yet.</div>}
      </div>
    </div>
  );
}
