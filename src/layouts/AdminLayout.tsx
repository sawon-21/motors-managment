import React, { useEffect, useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { Home, Users, Bike, Banknote, Calendar, FileText, Settings as SettingsIcon, LogOut, Bell, Package, Menu, X } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { useSettings } from "../contexts/SettingsContext";
import { signOut } from "firebase/auth";
import { auth, db } from "../services/firebase";
import { collection, query, getDocs, where, setDoc, doc, onSnapshot } from "firebase/firestore";

export default function AdminLayout() {
  const { user, role, loading } = useAuth();
  const { settings } = useSettings();
  const location = useLocation();
  const navigate = useNavigate();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  useEffect(() => {
     if (role !== "admin") return;
     const generateAlerts = async () => {
        try {
           const now = Date.now();
           const todayStart = new Date().setHours(0,0,0,0);
           
           const q = query(collection(db, "installments"), where("status", "in", ["Pending", "Partial Paid"]));
           const snapshot = await getDocs(q);
           
           // Pre-fetch all customers for name mapping
           const custSnap = await getDocs(collection(db, "customers"));
           const customersMap = new Map();
           custSnap.forEach(c => customersMap.set(c.id, c.data()));

           snapshot.forEach(async (d) => {
              const inst = d.data();
              const daysDiff = Math.ceil((inst.dueDate - todayStart) / (1000 * 60 * 60 * 24));
              
              let alertType = null;
              if (daysDiff === 7) alertType = "7_days";
              else if (daysDiff === 3) alertType = "3_days";
              else if (daysDiff === 1) alertType = "1_day";
              else if (daysDiff === 0) alertType = "due_today";
              else if (daysDiff < 0) alertType = "overdue";

              if (alertType) {
                 const notifId = `alert_${d.id}_${alertType}`;
                 const cName = customersMap.get(inst.customerId)?.fullName || "অজ্ঞাত গ্রাহক";
                 
                 let msg = "";
                 if (alertType === "overdue") msg = `${cName} এর কিস্তি ওভারডিউ! কিস্তি #${inst.installmentNumber} এর সময় পার হয়ে গেছে। বকেয়া: ৳${Math.round(inst.dueAmount || 0).toLocaleString()}`;
                 else if (alertType === "due_today") msg = `${cName} এর আজকের কিস্তি! কিস্তি #${inst.installmentNumber} আজকে দিতে হবে। পরিমাণ: ৳${Math.round(inst.dueAmount || 0).toLocaleString()}`;
                 else msg = `${cName} এর কিস্তি রিমাইন্ডার: কিস্তি #${inst.installmentNumber} এর সময় ${daysDiff} দিন পর। বকেয়া: ৳${Math.round(inst.dueAmount || 0).toLocaleString()}`;

                 await setDoc(doc(db, "notifications", notifId), {
                    type: alertType,
                    message: msg,
                    saleId: inst.saleId,
                    customerId: inst.customerId,
                    status: "Unread",
                    createdAt: Date.now()
                 }, { merge: true }); // Merge true avoids overwriting read status if already generated
              }
           });
        } catch(e) { }
     };
     generateAlerts();
  }, [role]);

  // Close sidebar on navigation on mobile
  useEffect(() => {
     setIsSidebarOpen(false);
  }, [location.pathname]);

  if (loading) return <div className="flex h-screen items-center justify-center">Loading...</div>;

  if (role !== "admin") {
    return <div className="flex h-screen items-center justify-center">Access Denied</div>;
  }

  const handleLogout = async () => {
    await signOut(auth);
    navigate("/login");
  };

  const navItems = [
    { name: "ড্যাশবোর্ড (Dashboard)", path: "/admin", icon: Home },
    { name: "গ্রাহক তালিকা (Customers)", path: "/admin/customers", icon: Users },
    { name: "মোটরসাইকেল সেলস্ (Sales)", path: "/admin/sales", icon: Bike },
    { name: "বাইক কালেকশন (Inventory)", path: "/admin/inventory", icon: Package },
    { name: "কিস্তি তালিকা (Installments)", path: "/admin/installments", icon: Calendar },
    { name: "পেমেন্ট সংগ্রহ (Payments)", path: "/admin/payments", icon: Banknote },
    { name: "রিপোর্ট (Monthly Report)", path: "/admin/report", icon: FileText },
    { name: "সেটিংস (Settings)", path: "/admin/settings", icon: SettingsIcon },
  ];

  return (
    <div className="flex min-h-screen bg-slate-50/50">
      {/* Mobile Sidebar Overlay */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-20 md:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`fixed inset-y-0 left-0 w-64 bg-white/90 backdrop-blur-md shadow-[4px_0_24px_rgba(0,0,0,0.02)] border-r border-slate-200 flex flex-col z-30 transition-transform duration-300 ease-in-out ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}>
        <div className="flex items-center justify-between h-20 px-6 border-b border-slate-100 bg-gradient-to-r from-blue-50/50 to-indigo-50/50">
          <div className="flex items-center">
            <div className="p-2 bg-blue-600 rounded-xl shadow-sm mr-3">
               <Bike className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="font-bold text-lg bg-clip-text text-transparent bg-gradient-to-r from-blue-800 to-indigo-700 block truncate leading-tight w-32">{settings?.businessName || "MIMS Manager"}</span>
              <span className="text-[10px] uppercase font-bold tracking-wider text-blue-600/70">Admin Panel</span>
            </div>
          </div>
          <button className="md:hidden text-slate-500 hover:text-slate-800" onClick={() => setIsSidebarOpen(false)}>
            <X className="w-6 h-6" />
          </button>
        </div>
        <nav className="flex-1 overflow-y-auto py-6">
          <ul className="space-y-1.5 px-3">
            {navItems.map((item) => (
              <li key={item.path}>
                <Link
                  to={item.path}
                  className={`flex items-center px-4 py-3 rounded-xl text-sm font-semibold transition-all ${
                    location.pathname === item.path
                      ? "bg-blue-600 text-white shadow-md shadow-blue-200"
                      : "text-slate-600 hover:bg-slate-50 hover:text-blue-700"
                  }`}
                >
                  <item.icon className={`w-5 h-5 mr-3 ${location.pathname === item.path ? "text-blue-100" : "text-slate-400"}`} />
                  {item.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="p-4 border-t border-slate-100 bg-slate-50/50">
          <button
            onClick={handleLogout}
            className="flex items-center w-full px-4 py-3 text-sm font-semibold text-red-600 rounded-xl hover:bg-red-50 transition-colors"
          >
            <LogOut className="w-5 h-5 mr-3" />
            লগআউট (Logout)
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 md:ml-64 flex flex-col min-h-screen">
        <header className="h-20 bg-white/70 backdrop-blur-md border-b border-slate-200 flex items-center justify-between px-4 md:px-8 sticky top-0 z-10">
          <div className="flex items-center gap-3">
            <button className="md:hidden p-2 text-slate-600 hover:bg-slate-100 rounded-lg" onClick={() => setIsSidebarOpen(true)}>
              <Menu className="w-6 h-6" />
            </button>
            <h1 className="text-xl md:text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-slate-800 to-slate-600 w-32 md:w-auto truncate hide-text-overflow">
              {navItems.find((i) => i.path === location.pathname)?.name || "Dashboard"}
            </h1>
          </div>
          <div className="flex items-center space-x-3 md:space-x-6">
             <Link to="/admin/notifications" className="relative p-2.5 bg-white rounded-full border border-slate-200 shadow-sm hover:bg-slate-50 transition-colors group">
               <Bell className="w-5 h-5 text-slate-600 group-hover:text-blue-600" />
               <AdminNotificationBadge />
             </Link>
             <div className="flex items-center gap-2 md:gap-3 pl-3 md:pl-6 border-l border-slate-200">
               <div className="text-right hidden sm:block">
                 <p className="text-sm font-bold text-slate-800">{user?.email?.split('@')[0] || "Admin"}</p>
                 <p className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Administrator</p>
               </div>
               <div className="w-10 h-10 shrink-0 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-white flex items-center justify-center font-bold text-lg shadow-sm border-2 border-white">
                  {user?.email?.[0]?.toUpperCase() || "A"}
               </div>
             </div>
          </div>
        </header>

        <div className="flex-1 p-4 md:p-8 overflow-y-auto bg-transparent">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

function AdminNotificationBadge() {
  const [unread, setUnread] = React.useState(0);
  React.useEffect(() => {
     if ("Notification" in window && Notification.permission === "default") {
        Notification.requestPermission();
     }
     
     const unsub = onSnapshot(query(collection(db, "notifications"), where("status", "==", "Unread")), (snap) => {
        setUnread(snap.size);

        snap.docChanges().forEach(change => {
           if (change.type === "added") {
              const data = change.doc.data();
              if ("Notification" in window && Notification.permission === "granted" && data.createdAt > Date.now() - 60000) {
                 new Notification(data.type === "overdue" ? "Overdue Alert" : "Installment Alert", {
                    body: data.message,
                    icon: "/favicon.ico"
                 });
              }
           }
        });
     }, (error) => {
        console.error("AdminNotificationBadge error", error);
     });
     return () => unsub();
  }, []);
  
  if (unread === 0) return null;
  return (
      <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-[10px] font-bold flex items-center justify-center rounded-full">
         {unread > 9 ? "9+" : unread}
      </span>
  );
}
