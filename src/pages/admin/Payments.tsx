import React, { useState, useEffect } from "react";
import { Plus, Search } from "lucide-react";
import { collection, query, onSnapshot, doc, setDoc, updateDoc, getDoc, runTransaction } from "firebase/firestore";
import { db, auth } from "../../services/firebase";
import { Input } from "../../components/ui/input";
import { Button } from "../../components/ui/button";
import { Card, CardContent } from "../../components/ui/card";
import { handleFirestoreError, OperationType } from "../../services/errorHandler";
import { format } from "date-fns";

export default function PaymentsList() {
  const [payments, setPayments] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [installments, setInstallments] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    const unsubP = onSnapshot(query(collection(db, "payments")), (snapshot) => {
      setPayments(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
    }, error => handleFirestoreError(error, OperationType.LIST, "payments"));
    const unsubC = onSnapshot(query(collection(db, "customers")), (snapshot) => {
      setCustomers(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
    });
    const unsubI = onSnapshot(query(collection(db, "installments")), (snapshot) => {
      setInstallments(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
    });

    return () => { unsubP(); unsubC(); unsubI(); };
  }, []);

  const getCustomerName = (cId: string) => customers.find(c => c.id === cId)?.fullName || "Unknown";

  const filtered = payments.filter((p) =>
    getCustomerName(p.customerId).toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.receiptNumber?.includes(searchTerm)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h2 className="text-2xl font-bold tracking-tight">পেমেন্ট সংগ্রহ (Payments)</h2>
        <Button onClick={() => setIsModalOpen(true)}>
          <Plus className="w-4 h-4 mr-2" />
          পেমেন্ট গ্রহণ (Collect Payment)
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="p-4 border-b">
            <div className="relative max-w-sm">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-500" />
              <Input
                placeholder="রশিদ নম্বর বা নাম দিয়ে খুঁজুন..."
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
                  <th className="px-6 py-3">রশিদ নং (Receipt)</th>
                  <th className="px-6 py-3">গ্রাহক (Customer)</th>
                  <th className="px-6 py-3">পরিমাণ (Amount)</th>
                  <th className="px-6 py-3">পদ্ধতি (Method)</th>
                  <th className="px-6 py-3">তারিখ (Date)</th>
                  <th className="px-6 py-3 text-right">অ্যাকশন (Actions)</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {filtered.map((pay) => (
                  <tr key={pay.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 font-mono text-sm">{pay.receiptNumber}</td>
                    <td className="px-6 py-4 font-medium text-gray-900">{getCustomerName(pay.customerId)}</td>
                    <td className="px-6 py-4 text-green-600 font-bold">৳ {Math.round(pay.amount || 0).toLocaleString()}</td>
                    <td className="px-6 py-4">{pay.method}</td>
                    <td className="px-6 py-4">{format(new Date(pay.paymentDate), 'dd MMM yyyy')}</td>
                    <td className="px-6 py-4 text-right">
                      <Button variant="outline" size="sm" onClick={() => {
                        const content = `
                          <html>
                          <head><title>Receipt</title><style>body { font-family: sans-serif; padding: 20px; text-align: center; } h1 { margin-bottom: 5px; } p { margin: 5px 0; } .bold { font-weight: bold; } .separator { border-top: 1px dashed #ccc; margin: 20px 0; }</style></head>
                          <body>
                            <h1>Motorcycle Installments</h1>
                            <p>Receipt No: <span class="bold">${pay.receiptNumber}</span></p>
                            <div class="separator"></div>
                            <p>Customer: <span class="bold">${getCustomerName(pay.customerId)}</span></p>
                            <p>Date: ${format(new Date(pay.paymentDate), 'dd MMM yyyy')}</p>
                            <p>Payment Method: ${pay.method}</p>
                            <div class="separator"></div>
                            <p>Amount Paid: <span class="bold">৳ ${Math.round(pay.amount || 0).toLocaleString()}</span></p>
                            <div class="separator"></div>
                            <p>Thank You!</p>
                            <script>window.print(); window.close();</script>
                          </body>
                          </html>
                        `;
                        const printWindow = window.open('', '', 'width=400,height=600');
                        if (printWindow) {
                          printWindow.document.write(content);
                          printWindow.document.close();
                        }
                      }}>
                        রসিদ প্রিন্ট (Print)
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white p-6 rounded-lg shadow-lg max-w-lg w-full max-h-[90vh] overflow-y-auto">
             <h3 className="text-lg font-bold mb-4">পেমেন্ট গ্রহণ</h3>
             <NewPaymentForm 
               customers={customers} 
               installments={installments.filter(i => i.status !== 'Paid')} 
               onClose={() => setIsModalOpen(false)} 
              />
          </div>
        </div>
      )}
    </div>
  );
}

function NewPaymentForm({ customers, installments, onClose }: { customers: any[], installments: any[], onClose: () => void }) {
  const [formData, setFormData] = useState({
    customerId: "",
    installmentId: "",
    amount: "" as any,
    method: "Cash",
    notes: ""
  });

  const availableInstallments = installments.filter(i => i.customerId === formData.customerId);
  const selectedInstallment = installments.find(i => i.id === formData.installmentId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.installmentId || formData.amount <= 0 || !selectedInstallment) return;
    
    // Prevent overpayment
    if (formData.amount > selectedInstallment.dueAmount) {
       alert("পেমেন্ট পরিমাণ বকেয়া থেকে বেশি হতে পারে না। (Payment cannot exceed due amount)");
       return;
    }

    try {
      const paymentRef = doc(collection(db, "payments"));
      const receiptNumber = "RCPT-" + Math.floor(100000 + Math.random() * 900000);
      const paymentAmount = Math.round(Number(formData.amount));

      await runTransaction(db, async (transaction) => {
        const instRef = doc(db, "installments", formData.installmentId);
        const saleRef = doc(db, "sales", selectedInstallment.saleId);

        const instSnap = await transaction.get(instRef);
        const saleSnap = await transaction.get(saleRef);

        if (!instSnap.exists() || !saleSnap.exists()) {
           throw new Error("Installment or Sale not found");
        }

        const instData = instSnap.data();
        const saleData = saleSnap.data();

        const newPaidAmount = (instData.paidAmount || 0) + paymentAmount;
        const newDueAmount = (instData.dueAmount || 0) - paymentAmount;
        const newStatus = newDueAmount <= 0 ? "Paid" : "Partial Paid";

        const newSaleRemaining = Math.max((Math.round(saleData.remainingBalance || 0)) - paymentAmount, 0);
        const newSaleStatus = newSaleRemaining <= 0 ? "Completed" : "Active";

        transaction.set(paymentRef, {
          installmentId: formData.installmentId,
          saleId: selectedInstallment.saleId,
          customerId: formData.customerId,
          customerUserId: selectedInstallment.customerUserId,
          amount: paymentAmount,
          paymentDate: Date.now(),
          method: formData.method,
          receiptNumber,
          notes: formData.notes,
          createdAt: Date.now(),
          createdBy: auth.currentUser?.uid || "admin",
        });

        transaction.update(instRef, {
          paidAmount: newPaidAmount,
          dueAmount: newDueAmount > 0 ? newDueAmount : 0,
          status: newStatus,
          paymentDate: Date.now()
        });

        transaction.update(saleRef, {
          remainingBalance: newSaleRemaining,
          status: newSaleStatus
        });
      });

      onClose();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, "payments");
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-emerald-800 mb-1">গ্রাহক (Customer) *</label>
        <select 
          required 
          className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-1 text-sm shadow-sm placeholder:text-gray-400 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
          value={formData.customerId}
          onChange={e => setFormData({...formData, customerId: e.target.value, installmentId: ""})}
        >
          <option value="">গ্রাহক নির্বাচন করুন (Select Customer) *</option>
          {customers.map(c => <option key={c.id} value={c.id}>{c.fullName}</option>)}
        </select>
      </div>

      {formData.customerId && (
        <div>
          <label className="block text-sm font-medium text-emerald-800 mb-1">কিস্তি (Installment) *</label>
          <select 
            required 
            className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-1 text-sm shadow-sm focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
            value={formData.installmentId}
            onChange={e => {
              const inst = availableInstallments.find(i => i.id === e.target.value);
              setFormData({
                ...formData, 
                installmentId: e.target.value, 
                amount: inst ? inst.dueAmount : ""
              });
            }}
          >
            <option value="">কিস্তি নির্বাচন করুন (Select Installment) *</option>
            {availableInstallments.map(i => (
              <option key={i.id} value={i.id}>
                কিস্তি #{i.installmentNumber} - বকেয়া: ৳{Math.round(i.dueAmount || 0).toLocaleString()}
              </option>
            ))}
          </select>
        </div>
      )}

      <div>
        <label className="block text-sm font-medium text-emerald-800 mb-1">পরিমাণ (Amount) *</label>
        <Input required type="number" min="1" max={selectedInstallment ? selectedInstallment.dueAmount : undefined} placeholder="পরিমাণ (Amount) *" value={formData.amount} onChange={e => setFormData({...formData, amount: e.target.value})} />
      </div>

      <div>
        <label className="block text-sm font-medium text-emerald-800 mb-1">মেথড (Method) *</label>
        <select 
          required 
          className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-1 text-sm shadow-sm focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
          value={formData.method}
          onChange={e => setFormData({...formData, method: e.target.value})}
        >
          <option value="" disabled>পেমেন্ট মেথড (Payment Method) *</option>
          <option value="Cash">Cash (ক্যাশ)</option>
          <option value="bKash">bKash (বিকাশ)</option>
          <option value="Nagad">Nagad (নগদ)</option>
          <option value="Bank">Bank (ব্যাংক)</option>
        </select>
      </div>

      <div className="flex justify-end gap-2 mt-6">
        <Button type="button" variant="outline" onClick={onClose} className="rounded-xl border-emerald-200 hover:bg-emerald-50">বাতিল (Cancel)</Button>
        <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-md">জমা দিন (Submit)</Button>
      </div>
    </form>
  );
}
