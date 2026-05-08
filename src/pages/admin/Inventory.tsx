import React, { useState, useEffect } from "react";
import { Plus, Search, Edit } from "lucide-react";
import { format } from "date-fns";
import { collection, query, onSnapshot, addDoc, doc, setDoc, deleteDoc } from "firebase/firestore";
import { db } from "../../services/firebase";
import { Input } from "../../components/ui/input";
import { Button } from "../../components/ui/button";
import { Card, CardContent } from "../../components/ui/card";
import { handleFirestoreError, OperationType } from "../../services/errorHandler";

export default function InventoryList() {
  const [bikes, setBikes] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBike, setEditingBike] = useState<any>(null);

  useEffect(() => {
    const q = query(collection(db, "inventory"));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const list = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
        setBikes(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, "inventory")
    );
    return () => unsubscribe();
  }, []);

  const filteredBikes = bikes.filter((b) =>
    (b.brand + " " + b.model)?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleDelete = async (id: string) => {
    if(window.confirm("আপনি কি নিশ্চিত মুছে ফেলতে চান?")) {
      await deleteDoc(doc(db, "inventory", id));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h2 className="text-2xl font-bold tracking-tight">মোটর সাইকেল কালেকশন (Inventory)</h2>
        <Button onClick={() => { setEditingBike(null); setIsModalOpen(true); }}>
          <Plus className="w-4 h-4 mr-2" />
          নতুন বাইক (New Bike)
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="p-4 border-b">
            <div className="relative max-w-sm">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-500" />
              <Input
                placeholder="মডেল বা ব্র্যান্ড দিয়ে খুঁজুন..."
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
                  <th className="px-6 py-3">ব্র্যান্ড (Brand)</th>
                  <th className="px-6 py-3">মডেল (Model)</th>
                  <th className="px-6 py-3">যুক্ত করার তারিখ (Date)</th>
                  <th className="px-6 py-3">স্টক (Quantity)</th>
                  <th className="px-6 py-3 text-right">অ্যাকশন (Actions)</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {filteredBikes.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-8 text-center text-gray-500">
                      কোনো কালেকশন পাওয়া যায়নি।
                    </td>
                  </tr>
                ) : (
                  filteredBikes.map((bike) => (
                    <tr key={bike.id} className={`hover:bg-gray-50 ${bike.quantity <= 0 ? "bg-red-50 hover:bg-red-100" : ""}`}>
                      <td className="px-6 py-4 font-medium text-gray-900">{bike.brand}</td>
                      <td className="px-6 py-4">{bike.model}</td>
                      <td className="px-6 py-4 text-gray-500">{bike.createdAt ? format(new Date(bike.createdAt), "dd MMM yyyy") : "N/A"}</td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-1 rounded-full text-xs font-bold ${bike.quantity > 5 ? 'bg-green-100 text-green-800' : bike.quantity > 0 ? 'bg-amber-100 text-amber-800' : 'bg-red-100 text-red-800'}`}>
                           {bike.quantity}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right flex justify-end gap-2">
                        <Button variant="ghost" size="icon" onClick={() => { setEditingBike(bike); setIsModalOpen(true); }}>
                           <Edit className="w-4 h-4 text-blue-600" />
                        </Button>
                        <Button variant="ghost" size="sm" className="text-red-500" onClick={() => handleDelete(bike.id)}>Delete</Button>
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
             <h3 className="text-lg font-bold mb-4">{editingBike ? 'বাইক এডিট করুন' : 'নতুন বাইক যোগ করুন'}</h3>
             <NewBikeForm 
                initialData={editingBike} 
                onClose={() => setIsModalOpen(false)} 
             />
          </div>
        </div>
      )}
    </div>
  );
}

function NewBikeForm({ initialData, onClose }: { initialData?: any, onClose: () => void }) {
  const [formData, setFormData] = useState({
    brand: initialData?.brand || "",
    model: initialData?.model || "",
    quantity: initialData?.quantity || 1,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (initialData?.id) {
         await setDoc(doc(db, "inventory", initialData.id), formData, { merge: true });
      } else {
         await addDoc(collection(db, "inventory"), {
           ...formData,
           createdAt: Date.now()
         });
      }
      onClose();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, "inventory");
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-emerald-800 mb-1">ব্র্যান্ড (Brand) *</label>
        <Input required placeholder="ব্র্যান্ড (Brand) e.g., Yamaha" value={formData.brand} onChange={e => setFormData({...formData, brand: e.target.value})} />
      </div>
      <div>
        <label className="block text-sm font-medium text-emerald-800 mb-1">মডেল (Model) *</label>
        <Input required placeholder="মডেল (Model) e.g., FZ-S FI V3" value={formData.model} onChange={e => setFormData({...formData, model: e.target.value})} />
      </div>
      <div>
        <label className="block text-sm font-medium text-emerald-800 mb-1">স্টক সংখ্যা (Quantity) *</label>
        <Input required type="number" min="0" placeholder="স্টক সংখ্যা (Quantity)" value={formData.quantity} onChange={e => setFormData({...formData, quantity: Number(e.target.value)})} />
      </div>
      <div className="flex justify-end gap-2 mt-6">
        <Button type="button" variant="outline" onClick={onClose} className="rounded-xl border-emerald-200 hover:bg-emerald-50">বাতিল (Cancel)</Button>
        <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-md">সেভ করুন (Save)</Button>
      </div>
    </form>
  );
}
