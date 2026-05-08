import React, { useState, useEffect } from "react";
import { collection, getDocs, query, where } from "firebase/firestore";
import { db } from "../../services/firebase";
import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { format } from "date-fns";

export default function Report() {
  const [selectedMonth, setSelectedMonth] = useState(format(new Date(), "yyyy-MM"));
  const [reportData, setReportData] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const generateReport = async () => {
    setLoading(true);
    try {
      const parts = selectedMonth.split('-');
      const year = parseInt(parts[0]);
      const month = parseInt(parts[1]) - 1; // 0-indexed

      const startOfMonth = new Date(year, month, 1).getTime();
      const endOfMonth = new Date(year, month + 1, 0, 23, 59, 59).getTime();

      // Fetch installments due this month
      // Normally requires composite index, we can just fetch all and filter in memory for low scale
      const instSnapshot = await getDocs(collection(db, "installments"));
      let expected = 0;
      let targetCollected = 0;
      let targetDue = 0;

      const expectedInstallments: any[] = [];
      instSnapshot.forEach((doc) => {
        const d = doc.data();
        if (d.dueDate >= startOfMonth && d.dueDate <= endOfMonth) {
           expected += d.amount;
           targetCollected += d.paidAmount;
           targetDue += d.dueAmount;
           expectedInstallments.push({id: doc.id, ...d});
        }
      });

      // Filter by payments actually made this month (could be for previous month defaults)
      const paySnapshot = await getDocs(collection(db, "payments"));
      let actuallyCollected = 0;
      paySnapshot.forEach((doc) => {
        const d = doc.data();
        if (d.paymentDate >= startOfMonth && d.paymentDate <= endOfMonth) {
          actuallyCollected += d.amount;
        }
      });

      setReportData({
        month: selectedMonth,
        expected,
        targetCollected,
        targetDue,
        actuallyCollected,
        expectedInstallments
      });
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold tracking-tight">মাসিক রিপোর্ট (Monthly Report)</h2>

      <Card>
        <CardContent className="p-6">
          <div className="flex gap-4 items-end">
            <div>
              <label className="block text-sm font-medium mb-1">মাস নির্বাচন করুন (Select Month)</label>
              <Input type="month" value={selectedMonth} onChange={(e) => setSelectedMonth(e.target.value)} />
            </div>
            <Button onClick={generateReport} disabled={loading}>
              {loading ? 'জেনারেট হচ্ছে...' : 'রিপোর্ট তৈরি করুন'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {reportData && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-gray-500">প্রত্যাশিত আদায় (Expected Target)</CardTitle></CardHeader>
            <CardContent><h3 className="text-2xl font-bold">৳ {reportData.expected}</h3></CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-gray-500">টার্গেট আদায় (Target Collected)</CardTitle></CardHeader>
            <CardContent><h3 className="text-2xl font-bold text-green-600">৳ {reportData.targetCollected}</h3></CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-gray-500">টার্গেট বকেয়া (Target Due)</CardTitle></CardHeader>
            <CardContent><h3 className="text-2xl font-bold text-red-600">৳ {reportData.targetDue}</h3></CardContent>
          </Card>
          <Card className="bg-blue-50 border-blue-100">
            <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-blue-700">সর্বমোট আদায় (Total Actually Collected)</CardTitle></CardHeader>
            <CardContent><h3 className="text-3xl font-bold text-blue-900">৳ {reportData.actuallyCollected}</h3></CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
