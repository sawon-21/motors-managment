import React, { useState, useEffect } from "react";
import { Plus, Search } from "lucide-react";
import { collection, query, onSnapshot, doc, setDoc, updateDoc } from "firebase/firestore";
import { db, auth } from "../../services/firebase";
import { Input } from "../../components/ui/input";
import { Button } from "../../components/ui/button";
import { Card, CardContent } from "../../components/ui/card";
import { handleFirestoreError, OperationType } from "../../services/errorHandler";
import { format } from "date-fns";

export default function SalesList() {
  const [sales, setSales] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [inventory, setInventory] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    const unsubSales = onSnapshot(query(collection(db, "sales")), (snapshot) => {
      setSales(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
    }, error => handleFirestoreError(error, OperationType.LIST, "sales"));

    const unsubCustomers = onSnapshot(query(collection(db, "customers")), (snapshot) => {
      setCustomers(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
    }, error => handleFirestoreError(error, OperationType.LIST, "customers"));

    const unsubInventory = onSnapshot(query(collection(db, "inventory")), (snapshot) => {
      setInventory(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
    }, error => handleFirestoreError(error, OperationType.LIST, "inventory"));

    return () => {
      unsubSales();
      unsubCustomers();
      unsubInventory();
    };
  }, []);

  const getCustomerName = (cId: string) => customers.find(c => c.id === cId)?.fullName || "Unknown";

  const filteredSales = sales.filter((s) =>
    s.registrationNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    getCustomerName(s.customerId).toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h2 className="text-2xl font-bold tracking-tight">মোটরসাইকেল সেলস্ (Sales)</h2>
        <Button onClick={() => setIsModalOpen(true)}>
          <Plus className="w-4 h-4 mr-2" />
          নতুন সেল (New Sale)
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="p-4 border-b">
            <div className="relative max-w-sm">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-500" />
              <Input
                placeholder="রেজিস্ট্রেশন নম্বর বা নাম দিয়ে খুঁজুন..."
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
                  <th className="px-6 py-3">তারিখ (Date)</th>
                  <th className="px-6 py-3">গ্রাহক (Customer)</th>
                  <th className="px-6 py-3">বাইক (Bike)</th>
                  <th className="px-6 py-3">রেজিঃ নম্বর (Reg No)</th>
                  <th className="px-6 py-3">মূল্য (Price)</th>
                  <th className="px-6 py-3">বকেয়া (Due)</th>
                  <th className="px-6 py-3">স্ট্যাটাস (Status)</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {filteredSales.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-8 text-center text-gray-500">
                      কোনো সেল পাওয়া যায়নি। (No sales found)
                    </td>
                  </tr>
                ) : (
                  filteredSales.map((sale) => (
                    <tr key={sale.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 text-gray-500">{sale.createdAt ? format(new Date(sale.createdAt), "dd MMM yyyy") : "N/A"}</td>
                      <td className="px-6 py-4 font-medium text-gray-900">
                        {getCustomerName(sale.customerId)}
                        {sale.notes && <div className="text-xs text-gray-500 mt-1 line-clamp-1">{sale.notes}</div>}
                      </td>
                      <td className="px-6 py-4">{sale.brand} {sale.model}</td>
                      <td className="px-6 py-4">{sale.registrationNumber || "N/A"}</td>
                      <td className="px-6 py-4">৳ {Math.round(sale.totalSellingPrice || 0).toLocaleString()}</td>
                      <td className="px-6 py-4 text-red-600 font-semibold">৳ {Math.round(sale.remainingBalance || 0).toLocaleString()}</td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${sale.status === 'Active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                          {sale.status}
                        </span>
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
          <div className="bg-white p-6 rounded-lg shadow-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
             <h3 className="text-lg font-bold mb-4">নতুন মোটরসাইকেল সেলস্</h3>
             <NewSaleForm 
               customers={customers} 
               inventory={inventory}
               onClose={() => setIsModalOpen(false)} 
             />
          </div>
        </div>
      )}
    </div>
  );
}

function NewSaleForm({ customers, inventory, onClose }: { customers: any[], inventory: any[], onClose: () => void }) {
  const [formData, setFormData] = useState({
    customerId: "",
    bikeId: "",
    registrationNumber: "",
    engineNumber: "",
    chassisNumber: "",
    totalSellingPrice: "" as any,
    downPayment: "" as any,
    numberOfInstallments: "" as any,
    installmentStartDate: format(new Date(), "yyyy-MM-dd"),
    notes: ""
  });

  const selectedBike = inventory.find(b => b.id === formData.bikeId);
  const numInst = Number(formData.numberOfInstallments) || 0;
  const remainingBalance = Math.round((Number(formData.totalSellingPrice) || 0) - (Number(formData.downPayment) || 0));
  const monthlyInstallmentAmount = numInst > 0 ? Math.round(remainingBalance / numInst) : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.customerId || !formData.bikeId || Number(formData.totalSellingPrice) <= 0) return;

    try {
      const saleRef = doc(collection(db, "sales"));
      const saleId = saleRef.id;
      
      const sellingDate = Date.now();
      const startDate = new Date(formData.installmentStartDate).getTime();

      const cUser = customers.find(c => c.id === formData.customerId);
      const customerUserId = cUser?.userId || "unlinked"; // To satisfy DB rules constraints

      await setDoc(saleRef, {
        customerId: formData.customerId,
        customerUserId: customerUserId,
        brand: selectedBike?.brand || "",
        model: selectedBike?.model || "",
        registrationNumber: formData.registrationNumber,
        engineNumber: formData.engineNumber,
        chassisNumber: formData.chassisNumber,
        totalSellingPrice: Math.round(Number(formData.totalSellingPrice)),
        downPayment: Math.round(Number(formData.downPayment)),
        remainingBalance: remainingBalance,
        numberOfInstallments: numInst,
        monthlyInstallmentAmount: monthlyInstallmentAmount,
        status: "Active",
        notes: formData.notes || "",
        createdAt: sellingDate,
      });

      // Generate Installments
      for (let i = 1; i <= numInst; i++) {
        const instRef = doc(collection(db, "installments"));
        const dueDate = new Date(startDate);
        dueDate.setMonth(dueDate.getMonth() + (i - 1));
        
        await setDoc(instRef, {
          saleId: saleId,
          customerId: formData.customerId,
          customerUserId: customerUserId,
          installmentNumber: i,
          dueDate: dueDate.getTime(),
          amount: monthlyInstallmentAmount,
          paidAmount: 0,
          dueAmount: monthlyInstallmentAmount,
          status: "Pending",
          createdAt: Date.now()
        });
      }

      if (selectedBike) {
         const inventoryRef = doc(db, "inventory", selectedBike.id);
         const newQuantity = (selectedBike.quantity || 0) - 1;
         await updateDoc(inventoryRef, { quantity: newQuantity > 0 ? newQuantity : 0 });
      }

      onClose();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, "sales");
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="col-span-1 sm:col-span-2">
          <label className="block text-sm font-medium text-emerald-800 mb-1">গ্রাহক নির্বাচন করুন (Select Customer) *</label>
          <select 
            required 
            className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-1 text-sm shadow-sm focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
            value={formData.customerId}
            onChange={e => setFormData({...formData, customerId: e.target.value})}
          >
            <option value="">গ্রাহক নির্বাচন করুন (Select Customer) *</option>
            {customers.map(c => <option key={c.id} value={c.id}>{c.customerId} - {c.fullName} - {c.mobile}</option>)}
          </select>
        </div>
        
        <div className="col-span-1 sm:col-span-2">
          <label className="block text-sm font-medium text-emerald-800 mb-1">বাইক মডেল নির্বাচন করুন (Select Bike) *</label>
          <select 
            required 
            className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-1 text-sm shadow-sm focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
            value={formData.bikeId}
            onChange={e => setFormData({...formData, bikeId: e.target.value})}
          >
            <option value="">বাইক মডেল নির্বাচন করুন (Select Bike) *</option>
            {inventory.filter(b => b.quantity > 0).map(b => <option key={b.id} value={b.id}>{b.brand} - {b.model} (Stock: {b.quantity})</option>)}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-emerald-800 mb-1">রেজিঃ নম্বর (Reg Number)</label>
          <Input placeholder="রেজিঃ নম্বর (Reg Number)" value={formData.registrationNumber} onChange={e => setFormData({...formData, registrationNumber: e.target.value})} />
        </div>
        <div>
          <label className="block text-sm font-medium text-emerald-800 mb-1">ইঞ্জিন নম্বর (Engine No)</label>
          <Input placeholder="ইঞ্জিন নম্বর (Engine No)" value={formData.engineNumber} onChange={e => setFormData({...formData, engineNumber: e.target.value})} />
        </div>
        <div>
          <label className="block text-sm font-medium text-emerald-800 mb-1">চ্যাসিস নম্বর (Chassis No)</label>
          <Input placeholder="চ্যাসিস নম্বর (Chassis No)" value={formData.chassisNumber} onChange={e => setFormData({...formData, chassisNumber: e.target.value})} />
        </div>
        <div>
          <label className="block text-sm font-medium text-emerald-800 mb-1">নোট (Notes)</label>
          <Input placeholder="নোট (Notes)" value={formData.notes || ""} onChange={e => setFormData({...formData, notes: e.target.value})} />
        </div>
        <div>
          <label className="block text-sm font-medium text-emerald-800 mb-1">মোট বিক্রয় মূল্য (Total Price) *</label>
          <Input required type="number" min="1" step="1" placeholder="মোট বিক্রয় মূল্য (Total Price) *" value={formData.totalSellingPrice} onChange={e => setFormData({...formData, totalSellingPrice: e.target.value})} />
        </div>
        <div>
          <label className="block text-sm font-medium text-emerald-800 mb-1">ডাউন পেমেন্ট (Down Payment) *</label>
          <Input required type="number" min="0" step="1" placeholder="ডাউন পেমেন্ট (Down Payment) *" value={formData.downPayment} onChange={e => setFormData({...formData, downPayment: e.target.value})} />
        </div>
        <div className="col-span-1 border-t sm:border-0 border-emerald-100 pt-2 sm:pt-0">
          <label className="block text-sm font-medium text-emerald-800 mb-1">কিস্তির সংখ্যা (Total Installments) *</label>
          <Input required type="number" min="1" step="1" placeholder="কিস্তির সংখ্যা (Total Installments) *" value={formData.numberOfInstallments} onChange={e => setFormData({...formData, numberOfInstallments: e.target.value})} />
        </div>
        <div className="col-span-1 pt-2 sm:pt-0">
          <label className="block text-sm font-medium text-emerald-800 mb-1">কিস্তি শুরুর তারিখ (Start Date) *</label>
          <Input required type="date" placeholder="কিস্তি শুরুর তারিখ (Start Date) *" value={formData.installmentStartDate} onChange={e => setFormData({...formData, installmentStartDate: e.target.value})} />
        </div>
        
        <div className="col-span-1 sm:col-span-2 bg-gradient-to-r from-emerald-50 to-teal-50 p-4 rounded-xl flex justify-between items-center text-emerald-900 border border-emerald-100 shadow-sm mt-2">
          <div>
            <span className="block text-[10px] sm:text-xs uppercase tracking-wider font-semibold opacity-70">বকেয়া (Remaining Balance)</span>
            <span className="text-lg sm:text-xl font-bold">৳ {remainingBalance > 0 ? remainingBalance.toLocaleString() : 0}</span>
          </div>
          <div className="text-right">
            <span className="block text-[10px] sm:text-xs uppercase tracking-wider font-semibold opacity-70">প্রতি মাসের কিস্তি</span>
            <span className="text-lg sm:text-xl font-bold">৳ {monthlyInstallmentAmount > 0 ? monthlyInstallmentAmount.toLocaleString() : "0"}</span>
          </div>
        </div>

      </div>

      <div className="flex justify-end gap-2 mt-6">
        <Button type="button" variant="outline" onClick={onClose} className="rounded-xl border-emerald-200 hover:bg-emerald-50 w-full sm:w-auto">বাতিল (Cancel)</Button>
        <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-md w-full sm:w-auto">সেভ করুন (Save)</Button>
      </div>
    </form>
  );
}
