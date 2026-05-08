import React, { useState, useEffect } from "react";
import { Plus, Search, Edit } from "lucide-react";
import { collection, query, onSnapshot, addDoc, doc, setDoc, runTransaction } from "firebase/firestore";
import { db } from "../../services/firebase";
import { Input } from "../../components/ui/input";
import { Button } from "../../components/ui/button";
import { Card, CardContent } from "../../components/ui/card";
import { handleFirestoreError, OperationType } from "../../services/errorHandler";

export default function CustomersList() {
  const [customers, setCustomers] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<any>(null);

  useEffect(() => {
    const q = query(collection(db, "customers"));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const list = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
        setCustomers(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, "customers")
    );
    return () => unsubscribe();
  }, []);

  const filteredCustomers = customers.filter((c) =>
    c.fullName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.mobile?.includes(searchTerm) ||
    c.customerId?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h2 className="text-2xl font-bold tracking-tight">গ্রাহক তালিকা (Customers)</h2>
        <Button onClick={() => { setEditingCustomer(null); setIsModalOpen(true); }}>
          <Plus className="w-4 h-4 mr-2" />
          নতুন গ্রাহক (New Customer)
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="p-4 border-b">
            <div className="relative max-w-sm">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-500" />
              <Input
                placeholder="ID, নাম বা মোবাইল নম্বর দিয়ে খুঁজুন..."
                className="pl-9"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-gray-50 text-gray-600 font-medium">
                <tr>
                  <th className="px-6 py-3">ID</th>
                  <th className="px-6 py-3">নাম (Name)</th>
                  <th className="px-6 py-3">মোবাইল (Mobile)</th>
                  <th className="px-6 py-3">ঠিকানা (Address)</th>
                  <th className="px-6 py-3 text-right">অ্যাকশন (Actions)</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {filteredCustomers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-8 text-center text-gray-500">
                      কোনো গ্রাহক পাওয়া যায়নি। (No customers found)
                    </td>
                  </tr>
                ) : (
                  filteredCustomers.map((customer) => (
                    <tr key={customer.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 font-medium text-gray-900">{customer.customerId}</td>
                      <td className="px-6 py-4">{customer.fullName}</td>
                      <td className="px-6 py-4">{customer.mobile}</td>
                      <td className="px-6 py-4">{customer.address}</td>
                      <td className="px-6 py-4 text-right">
                        <Button 
                           variant="ghost" 
                           size="sm" 
                           className="text-blue-600"
                           onClick={() => { setEditingCustomer(customer); setIsModalOpen(true); }}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white p-6 rounded-lg shadow-lg max-w-lg w-full max-h-[90vh] overflow-y-auto">
             <h3 className="text-lg font-bold mb-4">{editingCustomer ? "গ্রাহক তথ্য আপডেট করুন" : "নতুন গ্রাহক যোগ করুন"}</h3>
             <CustomerForm initialData={editingCustomer} onClose={() => setIsModalOpen(false)} />
          </div>
        </div>
      )}
    </div>
  );
}

function CustomerForm({ initialData, onClose }: { initialData?: any, onClose: () => void }) {
  const [formData, setFormData] = useState({
    fullName: initialData?.fullName || "",
    fatherName: initialData?.fatherName || "",
    mobile: initialData?.mobile || "",
    nid: initialData?.nid || "",
    address: initialData?.address || "",
    guarantorName: initialData?.guarantorName || "",
    guarantorMobile: initialData?.guarantorMobile || "",
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (initialData?.id) {
         // Update existing customer
         await setDoc(doc(db, "customers", initialData.id), {
           ...formData,
           updatedAt: Date.now()
         }, { merge: true });
      } else {
         // Create new customer with transaction for unique ID
         await runTransaction(db, async (transaction) => {
            const settingsRef = doc(db, "settings", "main");
            const settingsSnap = await transaction.get(settingsRef);
            
            let prefix = "CUST";
            let nextId = 1;

            if (settingsSnap.exists()) {
               const data = settingsSnap.data();
               if (data.customerIdPrefix) prefix = data.customerIdPrefix;
               if (data.nextCustomerId) nextId = data.nextCustomerId;
            }

            const paddedId = nextId.toString().padStart(4, "0");
            const customerId = `${prefix}-${paddedId}`;

            const newCustomerRef = doc(collection(db, "customers"));
            transaction.set(newCustomerRef, {
              ...formData,
              customerId,
              createdAt: Date.now(),
              updatedAt: Date.now()
            });

            // Update next sequence
            transaction.set(settingsRef, {
               nextCustomerId: nextId + 1
            }, { merge: true });
         });
      }
      onClose();
    } catch (error) {
      handleFirestoreError(error, initialData?.id ? OperationType.UPDATE : OperationType.CREATE, "customers");
    }
    setLoading(false);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-emerald-800 mb-1">নাম (Name) *</label>
        <Input required placeholder="নাম (Name) *" value={formData.fullName} onChange={e => setFormData({...formData, fullName: e.target.value})} />
      </div>
      <div>
        <label className="block text-sm font-medium text-emerald-800 mb-1">পিতার নাম (Father's Name) *</label>
        <Input required placeholder="পিতার নাম (Father's Name) *" value={formData.fatherName} onChange={e => setFormData({...formData, fatherName: e.target.value})} />
      </div>
      <div>
        <label className="block text-sm font-medium text-emerald-800 mb-1">মোবাইল (Mobile) *</label>
        <Input required minLength={11} placeholder="মোবাইল (Mobile) *" value={formData.mobile} onChange={e => setFormData({...formData, mobile: e.target.value})} />
      </div>
      <div>
        <label className="block text-sm font-medium text-emerald-800 mb-1">NID নম্বর *</label>
        <Input required placeholder="NID নম্বর *" value={formData.nid} onChange={e => setFormData({...formData, nid: e.target.value})} />
      </div>
      <div>
        <label className="block text-sm font-medium text-emerald-800 mb-1">ঠিকানা (Address) *</label>
        <Input required placeholder="ঠিকানা (Address) *" value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} />
      </div>
      <h4 className="font-semibold text-emerald-900 mt-4 pt-4 border-t border-emerald-100">গ্যারান্টর এর তথ্য (Guarantor Info)</h4>
      <div>
        <label className="block text-sm font-medium text-emerald-800 mb-1">গ্যারান্টর এর নাম (Guarantor Name) *</label>
        <Input required placeholder="গ্যারান্টর এর নাম (Guarantor Name) *" value={formData.guarantorName} onChange={e => setFormData({...formData, guarantorName: e.target.value})} />
      </div>
      <div>
        <label className="block text-sm font-medium text-emerald-800 mb-1">গ্যারান্টর মোবাইল (Guarantor Mobile) *</label>
        <Input required placeholder="গ্যারান্টর মোবাইল (Guarantor Mobile) *" value={formData.guarantorMobile} onChange={e => setFormData({...formData, guarantorMobile: e.target.value})} />
      </div>

      <div className="flex justify-end gap-2 mt-6">
        <Button type="button" variant="outline" onClick={onClose} disabled={loading} className="rounded-xl border-emerald-200 hover:bg-emerald-50">বাতিল (Cancel)</Button>
        <Button type="submit" disabled={loading} className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-md">{loading ? "Saving..." : "সেভ করুন (Save)"}</Button>
      </div>
    </form>
  );
}
