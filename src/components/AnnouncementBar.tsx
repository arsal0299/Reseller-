import { useEffect, useState } from "react";
import { api } from "../lib/api";

interface Announcement {
  id: string;
  message: string;
}

export default function AnnouncementBar() {
  const [items, setItems] = useState<Announcement[]>([]);

  useEffect(() => {
    api.get<Announcement[]>("/announcements").then(setItems).catch(() => {});
  }, []);

  if (items.length === 0) return null;

  return (
    <div className="bg-indigo-600 text-white text-sm py-2 px-4 overflow-hidden whitespace-nowrap">
      <div className="animate-[scroll_25s_linear_infinite] inline-block">
        {items.map((a) => (
          <span key={a.id} className="mx-8">📢 {a.message}</span>
        ))}
      </div>
    </div>
  );
}
