import { useState } from "react";
import Footer from "../components/Footer";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await login(email, password);
      navigate("/app");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#0b0e14] text-gray-100">
      <form onSubmit={submit} className="w-full max-w-sm bg-white/5 border border-white/10 rounded-2xl p-8">
        <h1 className="text-xl font-bold mb-6">Sign in</h1>
        {error && <div className="mb-4 text-sm text-red-400">{error}</div>}
        <input className="w-full mb-3 px-3 py-2 rounded-lg bg-white/10 border border-white/10" type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <input className="w-full mb-2 px-3 py-2 rounded-lg bg-white/10 border border-white/10" type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        <p className="mb-4 text-right"><Link to="/forgot-password" className="text-xs text-indigo-400">Forgot password?</Link></p>
        <button disabled={busy} className="w-full py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 font-semibold disabled:opacity-50">
          {busy ? "Signing in..." : "Sign in"}
        </button>
        <p className="mt-4 text-sm text-gray-400">No account? <Link to="/register" className="text-indigo-400">Register</Link></p>
      </form>
      <Footer />
    </div>
  );
}
