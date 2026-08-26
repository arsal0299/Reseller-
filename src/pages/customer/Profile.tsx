import { useState } from "react";
import { api } from "../../lib/api";
import { useAuth } from "../../context/AuthContext";

export default function Profile() {
  const { customer, refresh } = useAuth();
  const [displayName, setDisplayName] = useState(customer?.display_name || "");
  const [nameMsg, setNameMsg] = useState("");
  const [nameErr, setNameErr] = useState("");
  const [nameBusy, setNameBusy] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwMsg, setPwMsg] = useState("");
  const [pwErr, setPwErr] = useState("");
  const [pwBusy, setPwBusy] = useState(false);

  async function saveName(e: React.FormEvent) {
    e.preventDefault();
    setNameErr("");
    setNameMsg("");
    setNameBusy(true);
    try {
      await api.post("/customer/update-profile", { display_name: displayName });
      await refresh();
      setNameMsg("Saved.");
    } catch (err: any) {
      setNameErr(err.message);
    } finally {
      setNameBusy(false);
    }
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwErr("");
    setPwMsg("");
    if (newPassword !== confirmPassword) {
      setPwErr("New passwords don't match");
      return;
    }
    setPwBusy(true);
    try {
      await api.post("/customer/change-password", { currentPassword, newPassword });
      setPwMsg("Password updated.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: any) {
      setPwErr(err.message);
    } finally {
      setPwBusy(false);
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">Profile</h1>

      <div className="bg-white/5 border border-white/10 rounded-2xl p-6 mb-6">
        <div className="text-sm text-gray-400 mb-4">{customer?.email}</div>
        {nameErr && <div className="mb-3 text-sm text-red-400">{nameErr}</div>}
        {nameMsg && <div className="mb-3 text-sm text-emerald-400">{nameMsg}</div>}
        <form onSubmit={saveName} className="flex gap-2">
          <input
            className="flex-1 px-3 py-2 rounded-lg bg-white/10 border border-white/10"
            placeholder="Display name"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
          />
          <button disabled={nameBusy} className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 font-semibold disabled:opacity-50">
            {nameBusy ? "Saving..." : "Save"}
          </button>
        </form>
      </div>

      <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
        <h2 className="font-semibold mb-3">Change password</h2>
        {pwErr && <div className="mb-3 text-sm text-red-400">{pwErr}</div>}
        {pwMsg && <div className="mb-3 text-sm text-emerald-400">{pwMsg}</div>}
        <form onSubmit={changePassword} className="flex flex-col gap-3">
          <input type="password" className="px-3 py-2 rounded-lg bg-white/10 border border-white/10" placeholder="Current password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required />
          <input type="password" className="px-3 py-2 rounded-lg bg-white/10 border border-white/10" placeholder="New password (6+ chars)" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required minLength={6} />
          <input type="password" className="px-3 py-2 rounded-lg bg-white/10 border border-white/10" placeholder="Confirm new password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required minLength={6} />
          <button disabled={pwBusy} className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 font-semibold disabled:opacity-50 self-start">
            {pwBusy ? "Updating..." : "Update password"}
          </button>
        </form>
      </div>
    </div>
  );
}
