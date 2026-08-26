import { useEffect, useState } from "react";
import { api } from "../../lib/api";
import { useAdminAuth } from "../../context/AdminAuthContext";

export default function Security() {
  const { logout } = useAdminAuth();
  const [enabled, setEnabled] = useState(false);
  const [secret, setSecret] = useState("");
  const [otpauthUrl, setOtpauthUrl] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    const data = await api.get<{ enabled: boolean }>("/admin/2fa");
    setEnabled(data.enabled);
    setSecret("");
    setOtpauthUrl("");
  }

  useEffect(() => {
    load();
  }, []);

  async function startSetup() {
    setError("");
    const data = await api.post<{ secret: string; otpauthUrl: string }>("/admin/2fa", { action: "setup" });
    setSecret(data.secret);
    setOtpauthUrl(data.otpauthUrl);
  }

  async function confirmEnable(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setMessage("");
    setBusy(true);
    try {
      await api.post("/admin/2fa", { action: "enable", code });
      setMessage("Two-factor authentication is now ON.");
      setCode("");
      await load();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function disable(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setMessage("");
    setBusy(true);
    try {
      await api.post("/admin/2fa", { action: "disable", code });
      setMessage("Two-factor authentication is now OFF.");
      setCode("");
      await load();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function revokeAll() {
    if (!confirm("This logs out every admin session everywhere, including this one. Continue?")) return;
    await api.post("/admin/revoke-sessions");
    await logout();
    window.location.href = "/admin/login";
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">Security</h1>
      {error && <div className="mb-4 text-sm text-red-400">{error}</div>}
      {message && <div className="mb-4 text-sm text-emerald-400">{message}</div>}

      <div className="bg-white/5 border border-white/10 rounded-2xl p-6 mb-6">
        <h2 className="font-semibold mb-1">Two-factor authentication (2FA)</h2>
        <p className="text-sm text-gray-400 mb-4">
          {enabled
            ? "2FA is ON — admin login requires your password plus a 6-digit code."
            : "2FA is OFF — admin login only needs your username and password. Turning this on is strongly recommended."}
        </p>

        {!enabled && !secret && (
          <button onClick={startSetup} className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 font-semibold text-sm">
            Set up 2FA
          </button>
        )}

        {!enabled && secret && (
          <div>
            <p className="text-sm text-gray-400 mb-2">
              Add this as a new account in Google Authenticator, Authy, or 1Password (choose "Enter setup key manually"):
            </p>
            <div className="bg-black/30 rounded-lg p-3 font-mono text-sm break-all mb-2">{secret}</div>
            <p className="text-xs text-gray-500 mb-4">
              Account name: {"ResellerAdmin"} · Type: Time-based
            </p>
            <form onSubmit={confirmEnable} className="flex gap-2">
              <input
                className="flex-1 px-3 py-2 rounded-lg bg-white/10 border border-white/10 tracking-widest text-center font-mono"
                placeholder="000000"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                maxLength={6}
                required
              />
              <button disabled={busy} className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 font-semibold text-sm disabled:opacity-50">
                Confirm & enable
              </button>
            </form>
          </div>
        )}

        {enabled && (
          <form onSubmit={disable} className="flex gap-2">
            <input
              className="flex-1 px-3 py-2 rounded-lg bg-white/10 border border-white/10 tracking-widest text-center font-mono"
              placeholder="000000 to disable"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              maxLength={6}
              required
            />
            <button disabled={busy} className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 font-semibold text-sm disabled:opacity-50">
              Disable 2FA
            </button>
          </form>
        )}
      </div>

      <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
        <h2 className="font-semibold mb-1">Log out everywhere</h2>
        <p className="text-sm text-gray-400 mb-4">
          Instantly invalidates every admin session ever issued, on every device. Use this if you suspect
          your admin cookie or device may have been compromised.
        </p>
        <button onClick={revokeAll} className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 font-semibold text-sm">
          Log out all admin sessions
        </button>
      </div>
    </div>
  );
}
