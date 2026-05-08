import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import { SettingsProvider } from "./contexts/SettingsContext";
import Login from "./pages/Login";
import AdminLayout from "./layouts/AdminLayout";
import Dashboard from "./pages/admin/Dashboard";
import CustomersList from "./pages/admin/CustomersList";
import SalesList from "./pages/admin/SalesList";
import InstallmentsList from "./pages/admin/Installments";
import PaymentsList from "./pages/admin/Payments";
import Report from "./pages/admin/Report";
import Settings from "./pages/admin/Settings";
import NotificationsList from "./pages/admin/Notifications";
import InventoryList from "./pages/admin/Inventory";

import CustomerLayout from "./layouts/CustomerLayout";
import CustomerDashboard from "./pages/customer/CustomerDashboard";
import CustomerInstallments from "./pages/customer/CustomerInstallments";

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <div>Loading...</div>;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function RoleRouter() {
  const { user, role, loading } = useAuth();
  if (loading) return <div>Loading...</div>;
  if (!user) return <Navigate to="/login" replace />;

  if (role === "admin") {
    return <Navigate to="/admin" replace />;
  } else if (role === "customer") {
    return <Navigate to="/customer" replace />;
  } else {
    // If authenticated but no role defined yet (e.g. pending setup or unauthorized)
    return <div className="p-8 text-center text-red-500">You do not have a role assigned. Please contact the administrator.</div>;
  }
}

export default function App() {
  return (
    <AuthProvider>
      <SettingsProvider>
        <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <RoleRouter />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute>
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Dashboard />} />
            <Route path="customers" element={<CustomersList />} />
            <Route path="inventory" element={<InventoryList />} />
            <Route path="sales" element={<SalesList />} />
            <Route path="installments" element={<InstallmentsList />} />
            <Route path="payments" element={<PaymentsList />} />
            <Route path="report" element={<Report />} />
            <Route path="settings" element={<Settings />} />
            <Route path="notifications" element={<NotificationsList />} />
          </Route>
          <Route
            path="/customer"
            element={
              <ProtectedRoute>
                <CustomerLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<CustomerDashboard />} />
            <Route path="installments" element={<CustomerInstallments />} />
          </Route>
        </Routes>
      </BrowserRouter>
      </SettingsProvider>
    </AuthProvider>
  );
}
