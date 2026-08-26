import { useState } from "react";
import Footer from "../components/Footer";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../lib/api";

export default function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get("token") || "";
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (password !== confirm) {
      setError("Passwords don't match");
      return;
    }
    setBusy(true);
    try {
      await api.post("/customer/reset-password", { token, newPassword: password });
      navigate("/login");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (!token) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#0b0e14] text-gray-100">
        <div className="text-center">
          <p className="mb-4">This reset link is missing a token.</p>
          <Link to="/forgot-password" className="text-indigo-400">Request a new one</Link>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#0b0e14] text-gray-100">
      <form onSubmit={submit} className="w-full max-w-sm bg-white/5 border border-white/10 rounded-2xl p-8">
        <h1 className="text-xl font-bold mb-6">Set a new password</h1>
        {error && <div className="mb-4 text-sm text-red-400">{error}</div>}
        <input className="w-full mb-3 px-3 py-2 rounded-lg bg-white/10 border border-white/10" type="password" placeholder="New password (6+ chars)" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} />
        <input className="w-full mb-4 px-3 py-2 rounded-lg bg-white/10 border border-white/10" type="password" placeholder="Confirm new password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required minLength={6} />
        <button disabled={busy} className="w-full py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 font-semibold disabled:opacity-50">
          {busy ? "Saving..." : "Reset password"}
        </button>
      </form>
      <Footer />
    </div>
  );
}
