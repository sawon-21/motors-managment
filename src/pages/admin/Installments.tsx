import React, { useState, useEffect } from "react";
import { Search, ChevronDown, ChevronRight } from "lucide-react";
import { collection, query, onSnapshot, orderBy } from "firebase/firestore";
import { db } from "../../services/firebase";
import { Input } from "../../components/ui/input";
import { Card, CardContent } from "../../components/ui/card";
import { handleFirestoreError, OperationType } from "../../services/errorHandler";
import { format } from "date-fns";

export default function InstallmentsList() {
  const [installments, setInstallments] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [expandedCustomerIds, setExpandedCustomerIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    const q = query(collection(db, "installments"), orderBy("dueDate", "asc"));
    const unsub = onSnapshot(q, (snapshot) => {
      setInstallments(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
    }, error => handleFirestoreError(error, OperationType.LIST, "installments"));

    const unsubC = onSnapshot(query(collection(db, "customers")), (snapshot) => {
      setCustomers(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
    });

    return () => { unsub(); unsubC(); };
  }, []);

  const getCustomer = (cId: string) => customers.find(c => c.id === cId);

  // Group installments by customerId
  const groupedInst: Record<string, any[]> = {};
  installments.forEach(inst => {
    if (!groupedInst[inst.customerId]) groupedInst[inst.customerId] = [];
    groupedInst[inst.customerId].push(inst);
  });

  const filteredCustomerIds = Object.keys(groupedInst).filter(cId => {
    const c = getCustomer(cId);
    if (!c) return false;
    return c.fullName?.toLowerCase().includes(searchTerm.toLowerCase()) || 
           c.customerId?.toLowerCase().includes(searchTerm.toLowerCase());
  });

  const toggleExpand = (cId: string) => {
    const newSet = new Set(expandedCustomerIds);
    if (newSet.has(cId)) newSet.delete(cId);
    else newSet.add(cId);
    setExpandedCustomerIds(newSet);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold tracking-tight">কিস্তি তালিকা (Installments)</h2>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="p-4 border-b">
            <div className="relative max-w-sm">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-500" />
              <Input
                placeholder="গ্রাহকের নাম বা ID দিয়ে খুঁজুন..."
                className="pl-9"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
          <div className="p-4 space-y-4">
             {filteredCustomerIds.length === 0 ? (
                <div className="text-center text-gray-500 py-8">কোনো গ্রাহক পাওয়া যায়নি। (No records found)</div>
             ) : (
                filteredCustomerIds.map(cId => {
                   const c = getCustomer(cId);
                   const cInsts = groupedInst[cId];
                   const totalDueNum = cInsts.reduce((acc, curr) => acc + (curr.dueAmount || 0), 0);
                   const isExpanded = expandedCustomerIds.has(cId);
                   
                   return (
                     <div key={cId} className="border rounded-lg bg-white shadow-sm overflow-hidden">
                        <div 
                          className="flex items-center justify-between p-4 bg-gray-50 cursor-pointer hover:bg-gray-100 transition-colors"
                          onClick={() => toggleExpand(cId)}
                        >
                           <div className="flex items-center gap-4">
                              {isExpanded ? <ChevronDown className="w-5 h-5 text-gray-500" /> : <ChevronRight className="w-5 h-5 text-gray-500" />}
                              <div>
                                 <h3 className="font-bold text-gray-900">{c?.fullName || "Unknown"} <span className="text-sm font-normal text-gray-500 ml-2">{c?.customerId}</span></h3>
                                 <p className="text-sm text-gray-500">{cInsts.length} Installments</p>
                              </div>
                           </div>
                           <div className="text-right">
                              <p className="text-sm text-gray-500">মোট বকেয়া</p>
                              <p className="font-bold text-red-600">৳ {totalDueNum.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                           </div>
                        </div>

                        {isExpanded && (
                           <div className="border-t p-0 overflow-x-auto">
                              <table className="w-full text-sm text-left">
                                <thead className="bg-gray-50 text-gray-600 font-medium">
                                  <tr>
                                    <th className="px-6 py-3">কিস্তি নং</th>
                                    <th className="px-6 py-3">তারিখ (Due Date)</th>
                                    <th className="px-6 py-3">পরিমাণ (Amount)</th>
                                    <th className="px-6 py-3">বকেয়া (Due)</th>
                                    <th className="px-6 py-3">স্ট্যাটাস (Status)</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y border-t">
                                  {cInsts.map((inst) => (
                                    <tr key={inst.id} className="hover:bg-gray-50">
                                      <td className="px-6 py-3 font-medium text-gray-900">#{inst.installmentNumber}</td>
                                      <td className="px-6 py-3">{format(new Date(inst.dueDate), 'dd MMM yyyy')}</td>
                                      <td className="px-6 py-3 text-blue-600">৳ {inst.amount?.toFixed(2)}</td>
                                      <td className="px-6 py-3 text-red-600 font-medium">৳ {inst.dueAmount?.toFixed(2)}</td>
                                      <td className="px-6 py-3">
                                        <span className={`px-2 py-1 rounded-full text-[11px] font-medium 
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
                           </div>
                        )}
                     </div>
                   );
                })
             )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
