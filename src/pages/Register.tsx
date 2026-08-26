import { useState } from "react";
import Footer from "../components/Footer";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await register(email, password, name);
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
        <h1 className="text-xl font-bold mb-6">Create account</h1>
        {error && <div className="mb-4 text-sm text-red-400">{error}</div>}
        <input className="w-full mb-3 px-3 py-2 rounded-lg bg-white/10 border border-white/10" placeholder="Display name (optional)" value={name} onChange={(e) => setName(e.target.value)} />
        <input className="w-full mb-3 px-3 py-2 rounded-lg bg-white/10 border border-white/10" type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <input className="w-full mb-4 px-3 py-2 rounded-lg bg-white/10 border border-white/10" type="password" placeholder="Password (6+ chars)" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} />
        <button disabled={busy} className="w-full py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 font-semibold disabled:opacity-50">
          {busy ? "Creating..." : "Create account"}
        </button>
        <p className="mt-4 text-sm text-gray-400">Already have an account? <Link to="/login" className="text-indigo-400">Sign in</Link></p>
      </form>
      <Footer />
    </div>
  );
}
