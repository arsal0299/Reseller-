import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { AdminAuthProvider } from "./context/AdminAuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import AdminRoute from "./components/AdminRoute";
import CustomerLayout from "./components/CustomerLayout";
import AdminLayout from "./components/AdminLayout";

import Login from "./pages/Login";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";

import Dashboard from "./pages/customer/Dashboard";
import Services from "./pages/customer/Services";
import History from "./pages/customer/History";
import Smm from "./pages/customer/Smm";
import Wallet from "./pages/customer/Wallet";
import Profile from "./pages/customer/Profile";

import AdminLogin from "./pages/admin/AdminLogin";
import AdminDashboard from "./pages/admin/Dashboard";
import AdminSettings from "./pages/admin/Settings";
import AdminCatalog from "./pages/admin/Catalog";
import AdminSmmCatalog from "./pages/admin/SmmCatalog";
import AdminOrders from "./pages/admin/Orders";
import AdminSmmOrders from "./pages/admin/SmmOrders";
import AdminUsers from "./pages/admin/Users";
import AdminAnnouncements from "./pages/admin/Announcements";
import AdminWallet from "./pages/admin/Wallet";
import AdminSecurity from "./pages/admin/Security";

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AdminAuthProvider>
          <Routes>
            <Route path="/" element={<Navigate to="/app" replace />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />

            <Route path="/app" element={<ProtectedRoute><CustomerLayout /></ProtectedRoute>}>
              <Route index element={<Dashboard />} />
              <Route path="services" element={<Services />} />
              <Route path="smm" element={<Smm />} />
              <Route path="history" element={<History />} />
              <Route path="wallet" element={<Wallet />} />
              <Route path="profile" element={<Profile />} />
            </Route>

            <Route path="/admin/login" element={<AdminLogin />} />
            <Route path="/admin" element={<AdminRoute><AdminLayout /></AdminRoute>}>
              <Route index element={<AdminDashboard />} />
              <Route path="settings" element={<AdminSettings />} />
              <Route path="catalog" element={<AdminCatalog />} />
              <Route path="smm-catalog" element={<AdminSmmCatalog />} />
              <Route path="orders" element={<AdminOrders />} />
              <Route path="smm-orders" element={<AdminSmmOrders />} />
              <Route path="users" element={<AdminUsers />} />
              <Route path="announcements" element={<AdminAnnouncements />} />
              <Route path="wallet" element={<AdminWallet />} />
              <Route path="security" element={<AdminSecurity />} />
            </Route>

            <Route path="*" element={<Navigate to="/app" replace />} />
          </Routes>
        </AdminAuthProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
