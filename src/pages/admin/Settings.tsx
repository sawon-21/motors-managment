import React, { useState, useEffect } from "react";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "../../services/firebase";
import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Loader2 } from "lucide-react";

export default function Settings() {
  const [settings, setSettingsState] = useState({
    businessName: "",
    ownerName: "",
    mobile: "",
    address: "",
    customerIdPrefix: "CUST",
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchSettings = async () => {
      const docSnap = await getDoc(doc(db, "settings", "main"));
      if (docSnap.exists()) {
        const data = docSnap.data();
        setSettingsState({
          ...settings,
          ...data,
        });
      }
    };
    fetchSettings();
  }, []);

  const handleSave = async () => {
    setLoading(true);
    try {
      await setDoc(doc(db, "settings", "main"), settings, { merge: true });
      alert("Settings saved successfully");
    } catch (e: any) {
      alert(e.message);
    }
    setLoading(false);
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <h2 className="text-2xl font-bold tracking-tight">সেটিংস (Settings)</h2>

      <Card>
        <CardHeader>
          <CardTitle>ব্যবসার বিবরণ</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-emerald-800 mb-1">ব্যবসার নাম (Business Name)</label>
            <Input placeholder="ব্যবসার নাম (Business Name)" value={settings.businessName} onChange={(e) => setSettingsState({...settings, businessName: e.target.value})} />
          </div>
          <div>
            <label className="block text-sm font-medium text-emerald-800 mb-1">মালিকের নাম (Owner Name)</label>
            <Input placeholder="মালিকের নাম (Owner Name)" value={settings.ownerName} onChange={(e) => setSettingsState({...settings, ownerName: e.target.value})} />
          </div>
          <div>
            <label className="block text-sm font-medium text-emerald-800 mb-1">মোবাইল নম্বর (Mobile)</label>
            <Input placeholder="মোবাইল নম্বর (Mobile)" value={settings.mobile} onChange={(e) => setSettingsState({...settings, mobile: e.target.value})} />
          </div>
          <div>
            <label className="block text-sm font-medium text-emerald-800 mb-1">ঠিকানা (Address)</label>
            <Input placeholder="ঠিকানা (Address)" value={settings.address} onChange={(e) => setSettingsState({...settings, address: e.target.value})} />
          </div>
          <div>
            <label className="block text-sm font-medium text-emerald-800 mb-1">Customer ID Prefix (e.g., CUST)</label>
            <Input placeholder="Customer ID Prefix (e.g., CUST)" value={settings.customerIdPrefix} onChange={(e) => setSettingsState({...settings, customerIdPrefix: e.target.value})} />
          </div>
          <Button onClick={handleSave} disabled={loading} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-md">
             {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
             সেভ করুন
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}