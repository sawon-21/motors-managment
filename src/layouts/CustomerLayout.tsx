import React from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { Bike, LogOut, Home, Calendar } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { signOut } from "firebase/auth";
import { auth } from "../services/firebase";

export default function CustomerLayout() {
  const { role, loading } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  if (loading) return <div className="flex h-screen items-center justify-center">Loading...</div>;

  if (role !== "customer") {
    return <div className="flex h-screen items-center justify-center">Access Denied</div>;
  }

  const handleLogout = async () => {
    await signOut(auth);
    navigate("/login");
  };

  const navItems = [
    { name: "আমার হিসাব (My Account)", path: "/customer", icon: Home },
    { name: "কিস্তি সমূহ (My Installments)", path: "/customer/installments", icon: Calendar },
  ];

  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      {/* Top Navbar for Customer (Mobile friendly) */}
      <header className="h-16 bg-white border-b flex items-center justify-between px-4 sm:px-8">
        <div className="flex items-center">
          <Bike className="w-6 h-6 mr-2 text-blue-600" />
          <span className="font-bold text-lg text-gray-900">MIMS Portal</span>
        </div>
        <button
          onClick={handleLogout}
          className="flex items-center text-sm font-medium text-red-600 hover:text-red-800"
        >
          <LogOut className="w-5 h-5 mr-1" />
          <span className="hidden sm:inline">লগআউট</span>
        </button>
      </header>
      
      {/* Navigation Tabs */}
      <div className="bg-white border-b">
        <nav className="flex space-x-8 px-4 sm:px-8 overflow-x-auto">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center py-4 border-b-2 font-medium text-sm whitespace-nowrap transition-colors ${
                location.pathname === item.path
                  ? "border-blue-600 text-blue-600"
                  : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
              }`}
            >
              <item.icon className="w-4 h-4 mr-2" />
              {item.name}
            </Link>
          ))}
        </nav>
      </div>

      <main className="flex-1 p-4 sm:p-8 max-w-5xl mx-auto w-full">
        <Outlet />
      </main>
    </div>
  );
}
