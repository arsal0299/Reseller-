import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAdminAuth } from "../../context/AdminAuthContext";
import Footer from "../../components/Footer";

export default function AdminLogin() {
  const { login } = useAdminAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [needsCode, setNeedsCode] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await login(username, password, needsCode ? code : undefined);
      if (res.requires2fa) {
        setNeedsCode(true);
      } else if (res.ok) {
        navigate("/admin");
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#0b0e14] text-gray-100">
      <form onSubmit={submit} className="w-full max-w-sm bg-white/5 border border-white/10 rounded-2xl p-8">
        <h1 className="text-xl font-bold mb-6">Admin Login</h1>
        {error && <div className="mb-4 text-sm text-red-400">{error}</div>}

        {!needsCode ? (
          <>
            <input className="w-full mb-3 px-3 py-2 rounded-lg bg-white/10 border border-white/10" placeholder="Username" value={username} onChange={(e) => setUsername(e.target.value)} required autoFocus />
            <input className="w-full mb-4 px-3 py-2 rounded-lg bg-white/10 border border-white/10" type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </>
        ) : (
          <>
            <p className="text-sm text-gray-400 mb-3">Enter the 6-digit code from your authenticator app.</p>
            <input
              className="w-full mb-4 px-3 py-2 rounded-lg bg-white/10 border border-white/10 tracking-widest text-center text-lg font-mono"
              placeholder="000000"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              inputMode="numeric"
              maxLength={6}
              required
              autoFocus
            />
          </>
        )}

        <button disabled={busy} className="w-full py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 font-semibold disabled:opacity-50">
          {busy ? "Please wait..." : needsCode ? "Verify" : "Sign in"}
        </button>
      </form>
      <Footer />
    </div>
  );
}
