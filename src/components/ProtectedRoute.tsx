import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { customer, loading } = useAuth();
  if (loading) return <div className="p-8 text-center text-gray-400">Loading...</div>;
  if (!customer) return <Navigate to="/login" replace />;
  return <>{children}</>;
}
