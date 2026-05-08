import React, { useEffect, useState } from "react";
import { collection, query, onSnapshot, updateDoc, doc, writeBatch } from "firebase/firestore";
import { db } from "../../services/firebase";
import { Bell, Check, Clock, AlertTriangle, AlertCircle, Calendar } from "lucide-react";
import { Card, CardContent } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { format } from "date-fns";

export default function NotificationsList() {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);

  useEffect(() => {
    const unsubNotif = onSnapshot(query(collection(db, "notifications")), (snapshot) => {
       const list = snapshot.docs.map(d => ({id: d.id, ...d.data()})) as any[];
       list.sort((a,b) => b.createdAt - a.createdAt);
       setNotifications(list);
    });
    const unsubCust = onSnapshot(query(collection(db, "customers")), (snapshot) => {
       setCustomers(snapshot.docs.map(d => ({id: d.id, ...d.data()})));
    });
    return () => { unsubNotif(); unsubCust(); };
  }, []);

  const getCustomerName = (cId: string) => {
     const c = customers.find(c => c.id === cId);
     return c ? `${c.customerId} - ${c.fullName}` : 'Unknown Customer';
  };

  const markAllAsRead = async () => {
     const unread = notifications.filter(n => n.status === "Unread");
     const batch = writeBatch(db);
     unread.forEach(n => {
        batch.update(doc(db, "notifications", n.id), { status: "Seen" });
     });
     await batch.commit();
  };

  const markAsRead = async (id: string) => {
    await updateDoc(doc(db, "notifications", id), { status: "Seen" });
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between">
         <h2 className="text-2xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-blue-800 to-indigo-700">নোটিফিকেশন সেন্টার (Notifications)</h2>
         {notifications.some(n => n.status === "Unread") && (
            <Button onClick={markAllAsRead} variant="outline" className="rounded-xl border-blue-200 text-blue-700 hover:bg-blue-50">
               <Check className="w-4 h-4 mr-2" /> Mark all as read
            </Button>
         )}
      </div>
      
      {notifications.length === 0 ? (
         <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-slate-300">
            <Bell className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <p className="text-slate-500 font-medium">কোন নোটিফিকেশন নেই। (No notifications)</p>
         </div>
      ) : (
        <div className="space-y-4">
          {notifications.map(n => {
             const isUnread = n.status === "Unread";
             const iconMap: any = {
                "overdue": <AlertTriangle className="w-5 h-5" />,
                "due_today": <AlertCircle className="w-5 h-5" />,
                "1_day": <Clock className="w-5 h-5" />,
                "3_days": <Calendar className="w-5 h-5" />
             };
             const Icon = iconMap[n.type] || <Bell className="w-5 h-5" />;
             const iconColor = isUnread 
                ? (n.type === "overdue" ? "text-red-600 bg-red-100" : n.type === "due_today" ? "text-amber-600 bg-amber-100" : "text-blue-600 bg-blue-100") 
                : "text-slate-400 bg-slate-100";

             return (
             <Card key={n.id} className={`transition-all duration-300 ${isUnread ? "bg-white border-l-4 shadow-md hover:shadow-lg" : "bg-slate-50/50 border-slate-200 shadow-sm opacity-80"} ${isUnread && n.type === 'overdue' ? 'border-l-red-500' : isUnread && n.type === 'due_today' ? 'border-l-amber-500' : isUnread ? 'border-l-blue-500' : ''}`}>
                <CardContent className="p-5 flex items-start gap-4">
                  <div className={`p-3 rounded-2xl shrink-0 ${iconColor}`}>
                     {Icon}
                  </div>
                  <div className="flex-1">
                     <div className="flex justify-between items-start gap-4">
                        <div>
                           <h4 className={`text-base font-bold mb-1 ${isUnread ? "text-slate-900" : "text-slate-700"}`}>
                              {n.type === "overdue" ? "OVERDUE ALERT" : n.type === "due_today" ? "DUE TODAY" : "UPCOMING DUE"}
                           </h4>
                           <p className={`text-sm leading-relaxed ${isUnread ? "text-slate-800" : "text-slate-600"}`}>
                              {n.message}
                           </p>
                           {n.customerId && (
                              <div className="mt-2 text-xs font-semibold px-2.5 py-1 bg-slate-100 text-slate-600 inline-flex items-center rounded-lg">
                                 👤 {getCustomerName(n.customerId)}
                              </div>
                           )}
                        </div>
                        <div className="flex flex-col items-end gap-3 shrink-0">
                           <span className="text-xs font-medium text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full">
                              {format(new Date(n.createdAt), 'dd MMM yyyy, hh:mm a')}
                           </span>
                           {isUnread && (
                             <Button variant="ghost" size="sm" onClick={() => markAsRead(n.id)} className="h-8 text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg">
                               <Check className="w-4 h-4 mr-1.5" /> Mark as seen
                             </Button>
                           )}
                        </div>
                     </div>
                  </div>
                </CardContent>
             </Card>
             );
          })}
        </div>
      )}
    </div>
  );
}
