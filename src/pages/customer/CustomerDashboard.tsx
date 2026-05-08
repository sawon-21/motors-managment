import React, { useEffect, useState } from "react";
import { collection, query, where, onSnapshot } from "firebase/firestore";
import { db, auth } from "../../services/firebase";
import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/card";
import { format } from "date-fns";

export default function CustomerDashboard() {
  const [sales, setSales] = useState<any[]>([]);

  useEffect(() => {
    if (!auth.currentUser) return;
    
    // Customers can read their own sales
    const q = query(
      collection(db, "sales"),
      where("customerUserId", "==", auth.currentUser.uid)
    );
    
    const unsub = onSnapshot(q, (snapshot) => {
      setSales(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
    });

    return () => unsub();
  }, []);

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold tracking-tight">আমার মোটর সাইকেল (My Motorcycles)</h2>

      {sales.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-gray-500">
            আপনার কোনো মোটর সাইকেল সেল রেকর্ড নেই।
          </CardContent>
        </Card>
      ) : (
        sales.map(sale => (
          <Card key={sale.id} className="overflow-hidden">
            <div className="bg-blue-50 p-6 border-b border-blue-100 flex justify-between items-center">
               <div>
                  <h3 className="text-xl font-bold text-gray-900">{sale.brand} {sale.model}</h3>
                  <p className="text-sm text-gray-500 mt-1">রেজিঃ {sale.registrationNumber}</p>
               </div>
               <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm font-semibold">
                  {sale.status}
               </span>
            </div>
            <CardContent className="p-6">
               <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                 <div>
                    <p className="text-sm font-medium text-gray-500">মোট মূল্য (Total Price)</p>
                    <p className="text-lg font-bold">৳ {sale.totalSellingPrice}</p>
                 </div>
                 <div>
                    <p className="text-sm font-medium text-gray-500">ডাউন পেমেন্ট (Down Payment)</p>
                    <p className="text-lg font-bold">৳ {sale.downPayment}</p>
                 </div>
                 <div>
                    <p className="text-sm font-medium text-gray-500">বকেয়া (Remaining Balance)</p>
                    <p className="text-lg font-bold text-red-600">৳ {sale.remainingBalance}</p>
                 </div>
                 <div>
                    <p className="text-sm font-medium text-gray-500">মাসিক কিস্তি (Monthly)</p>
                    <p className="text-lg font-bold text-blue-600">৳ {sale.monthlyInstallmentAmount}</p>
                 </div>
               </div>
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
}
