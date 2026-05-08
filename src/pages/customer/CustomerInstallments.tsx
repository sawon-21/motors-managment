import React, { useEffect, useState } from "react";
import { collection, query, where, onSnapshot } from "firebase/firestore";
import { db, auth } from "../../services/firebase";
import { Card, CardContent } from "../../components/ui/card";
import { format } from "date-fns";

export default function CustomerInstallments() {
  const [installments, setInstallments] = useState<any[]>([]);

  useEffect(() => {
    if (!auth.currentUser) return;
    
    const q = query(
      collection(db, "installments"),
      where("customerUserId", "==", auth.currentUser.uid)
    );
    
    // We sort it on client side if indexes aren't fully deployed yet,
    // although for full-prod we setup indexes in the Firebase Console.
    const unsub = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as any));
      data.sort((a, b) => a.dueDate - b.dueDate);
      setInstallments(data);
    });

    return () => unsub();
  }, []);

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold tracking-tight">আমার কিস্তি সমূহ (My Installments)</h2>

      <Card>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-gray-50 text-gray-600 font-medium">
              <tr>
                <th className="px-6 py-3">কিস্তি নং (Inst. No)</th>
                <th className="px-6 py-3">তারিখ (Due Date)</th>
                <th className="px-6 py-3">পরিমাণ (Amount)</th>
                <th className="px-6 py-3">বকেয়া (Due Amount)</th>
                <th className="px-6 py-3">স্ট্যাটাস (Status)</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {installments.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-gray-500">
                    কোনো কিস্তি পাওয়া যায়নি।
                  </td>
                </tr>
              ) : installments.map((inst) => (
                <tr key={inst.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4">#{inst.installmentNumber}</td>
                  <td className="px-6 py-4">{format(new Date(inst.dueDate), 'dd MMM yyyy')}</td>
                  <td className="px-6 py-4 font-bold text-gray-900">৳ {inst.amount}</td>
                  <td className="px-6 py-4 font-bold text-red-600">৳ {inst.dueAmount}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium 
                        ${inst.status === 'Paid' ? 'bg-green-100 text-green-800' : 
                          inst.status === 'Overdue' ? 'bg-red-100 text-red-800' : 
                          inst.status === 'Partial Paid' ? 'bg-yellow-100 text-yellow-800' : 
                          'bg-gray-100 text-gray-800'}`}>
                        {inst.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
