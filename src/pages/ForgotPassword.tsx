import { useState } from "react";
import Footer from "../components/Footer";
import { Link } from "react-router-dom";
import { api } from "../lib/api";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setMessage("");
    setBusy(true);
    try {
      const res = await api.post<{ message: string }>("/customer/forgot-password", { email });
      setMessage(res.message);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#0b0e14] text-gray-100">
      <form onSubmit={submit} className="w-full max-w-sm bg-white/5 border border-white/10 rounded-2xl p-8">
        <h1 className="text-xl font-bold mb-2">Forgot password</h1>
        <p className="text-sm text-gray-400 mb-6">Enter your email and we'll send a reset link.</p>
        {error && <div className="mb-4 text-sm text-red-400">{error}</div>}
        {message && <div className="mb-4 text-sm text-emerald-400">{message}</div>}
        <input className="w-full mb-4 px-3 py-2 rounded-lg bg-white/10 border border-white/10" type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <button disabled={busy} className="w-full py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 font-semibold disabled:opacity-50">
          {busy ? "Sending..." : "Send reset link"}
        </button>
        <p className="mt-4 text-sm text-gray-400"><Link to="/login" className="text-indigo-400">Back to login</Link></p>
      </form>
    </div>
  );
}
