import React, { useEffect, useState } from "react";
import { CopyPlus, Clock, Wallet, CheckCircle, TrendingUp, Users, Banknote } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/card";
import { collection, onSnapshot, query, orderBy, limit, where } from "firebase/firestore";
import { db } from "../../services/firebase";
import { format } from "date-fns";
import { PieChart, Pie, Cell, Tooltip as PieTooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as BarTooltip } from "recharts";

export default function Dashboard() {
  const [stats, setStats] = useState({
    totalSales: 0,
    totalCustomers: 0,
    totalCollected: 0,
    totalDue: 0
  });

  const [customers, setCustomers] = useState<any[]>([]);

  useEffect(() => {
    const unsubSales = onSnapshot(collection(db, "sales"), snapshot => {
      setStats(prev => ({ ...prev, totalSales: snapshot.size }));
    });
    const unsubCustomers = onSnapshot(collection(db, "customers"), snapshot => {
      setStats(prev => ({ ...prev, totalCustomers: snapshot.size }));
      setCustomers(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    const unsubPayments = onSnapshot(collection(db, "payments"), snapshot => {
      let collected = 0;
      snapshot.forEach(doc => { collected += Math.round(doc.data().amount || 0) });
      setStats(prev => ({ ...prev, totalCollected: collected }));
    });
    const unsubInstallments = onSnapshot(collection(db, "installments"), snapshot => {
      let due = 0;
      const today = new Date().setHours(0,0,0,0);
      const tmo = today + 24*60*60*1000;
      const duesToday: any[] = [];
      snapshot.forEach(doc => {
         const data = doc.data();
         due += Math.round(data.dueAmount || 0);
         if (data.dueDate >= today && data.dueDate < tmo && data.status !== "Paid") {
            duesToday.push(data);
         }
      });
      setDuesTodayList(duesToday);
      setStats(prev => ({ ...prev, totalDue: due }));
    });

    const qPayments = query(collection(db, "payments"), orderBy("createdAt", "desc"), limit(5));
    const unsubRecentPayments = onSnapshot(qPayments, snap => {
       const list: any[] = [];
       snap.forEach(doc => list.push(doc.data()));
       setRecentPayments(list);
    });

    return () => { unsubSales(); unsubCustomers(); unsubPayments(); unsubInstallments(); unsubRecentPayments(); };
  }, []);

  const [duesTodayList, setDuesTodayList] = useState<any[]>([]);
  const [recentPayments, setRecentPayments] = useState<any[]>([]);
  const getCustomerDisplayInfo = (cId: string) => {
     const c = customers.find(c => c.id === cId);
     if (c && c.customerId) {
        return `${c.customerId} - ${c.fullName}`;
     }
     return cId;
  };

  const statCards = [
    { title: "মোট সেলস (Total Sales)", value: stats.totalSales.toString(), icon: TrendingUp, color: "text-blue-600", bg: "bg-blue-100" },
    { title: "মোট গ্রাহক (Total Customers)", value: stats.totalCustomers.toString(), icon: Users, color: "text-indigo-600", bg: "bg-indigo-100" },
    { title: "আদায়কৃত (Total Collected)", value: `৳ ${stats.totalCollected.toLocaleString()}`, icon: Wallet, color: "text-green-600", bg: "bg-green-100" },
    { title: "বকেয়া (Total Due)", value: `৳ ${stats.totalDue.toLocaleString()}`, icon: Clock, color: "text-amber-600", bg: "bg-amber-100" },
  ];

  const pieData = [
    { name: "Collected", value: stats.totalCollected, color: "#10b981" },
    { name: "Due", value: stats.totalDue, color: "#f59e0b" },
  ];

  return (
    <div className="space-y-6">
      {/* Stats row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat, index) => (
          <Card key={index} className="border-none shadow-sm">
            <CardContent className="p-6 flex items-center space-x-4">
              <div className={`p-3 rounded-xl ${stat.bg}`}>
                <stat.icon className={`w-6 h-6 ${stat.color}`} />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500">{stat.title}</p>
                <h4 className="text-2xl font-bold text-gray-900">{stat.value}</h4>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 border-none shadow-sm">
          <CardHeader>
            <CardTitle>আদায় ও বকেয়া (Collection vs Due)</CardTitle>
          </CardHeader>
          <CardContent>
             <div className="h-[300px] w-full flex items-center justify-center">
               {stats.totalCollected === 0 && stats.totalDue === 0 ? (
                 <div className="text-muted-foreground">No data available</div>
               ) : (
                 <ResponsiveContainer width="100%" height="100%">
                   <PieChart>
                     <Pie 
                       data={pieData} 
                       cx="50%" 
                       cy="50%" 
                       innerRadius={80} 
                       outerRadius={120} 
                       paddingAngle={5}
                       dataKey="value"
                     >
                        {pieData.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} />)}
                     </Pie>
                     <PieTooltip formatter={(val: number) => `৳ ${val.toLocaleString()}`} />
                   </PieChart>
                 </ResponsiveContainer>
               )}
             </div>
             <div className="flex justify-center gap-8 mt-4">
                <div className="flex items-center gap-2">
                   <div className="w-3 h-3 rounded-full bg-emerald-500"></div>
                   <span className="text-sm font-medium">Collected (৳{stats.totalCollected.toLocaleString()})</span>
                </div>
                <div className="flex items-center gap-2">
                   <div className="w-3 h-3 rounded-full bg-amber-500"></div>
                   <span className="text-sm font-medium">Due (৳{stats.totalDue.toLocaleString()})</span>
                </div>
             </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm">
          <CardHeader>
             <CardTitle>আজকের কিস্তি (Today's Dues)</CardTitle>
          </CardHeader>
          <CardContent>
             {duesTodayList.length === 0 ? (
               <div className="text-center text-gray-500 py-12 flex flex-col items-center">
                 <CheckCircle className="w-12 h-12 text-gray-300 mb-3" />
                 <p>কোন কিস্তি নেই (No dues today)</p>
               </div>
             ) : (
               <div className="space-y-4">
                  {duesTodayList.map((d, i) => (
                    <div key={i} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                       <div>
                          <p className="font-medium text-sm">Installation #{d.installmentNumber}</p>
                          <p className="text-xs text-gray-500 line-clamp-1">{getCustomerDisplayInfo(d.customerId)}</p>
                       </div>
                       <div className="text-right">
                          <p className="font-bold text-red-600">৳{Math.round(d.dueAmount || 0).toLocaleString()}</p>
                       </div>
                    </div>
                  ))}
               </div>
             )}
          </CardContent>
        </Card>
      </div>

      <Card className="border-none shadow-sm">
         <CardHeader>
            <CardTitle>সাম্প্রতিক পেমেন্ট (Recent Payments)</CardTitle>
         </CardHeader>
         <CardContent>
            {recentPayments.length === 0 ? (
              <div className="text-center text-gray-500 py-8">কোন পেমেন্ট নেই (No recent payments)</div>
            ) : (
               <div className="overflow-x-auto">
                 <table className="w-full text-sm text-left">
                   <thead className="text-xs text-gray-500 uppercase bg-gray-50">
                     <tr>
                       <th className="px-6 py-3">Date</th>
                       <th className="px-6 py-3">Customer ID</th>
                       <th className="px-6 py-3">Type</th>
                       <th className="px-6 py-3 text-right">Amount</th>
                     </tr>
                   </thead>
                   <tbody>
                      {recentPayments.map((p, i) => (
                        <tr key={i} className="border-b hover:bg-gray-50">
                           <td className="px-6 py-4">{format(new Date(p.paymentDate || p.createdAt), "dd MMM yyyy, hh:mm a")}</td>
                           <td className="px-6 py-4">{getCustomerDisplayInfo(p.customerId)}</td>
                           <td className="px-6 py-4"><span className="px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs">{p.method || "Cash"}</span></td>
                           <td className="px-6 py-4 text-right font-medium text-green-600">৳{Math.round(p.amount || 0).toLocaleString()}</td>
                        </tr>
                      ))}
                   </tbody>
                 </table>
               </div>
            )}
         </CardContent>
      </Card>
    </div>
  );
}
