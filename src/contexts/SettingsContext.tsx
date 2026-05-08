import React, { createContext, useContext, useEffect, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../services/firebase';

interface SettingsContextType {
  settings: {
    businessName: string;
    ownerName: string;
    mobile: string;
    address: string;
    customerIdPrefix: string;
    nextCustomerId: number;
    receiptMessage: string;
  };
  loading: boolean;
}

const defaultSettings = {
  businessName: "MIMS Motors",
  ownerName: "Admin",
  mobile: "+8801XXXXXXXXX",
  address: "Dhaka, Bangladesh",
  customerIdPrefix: "CUST",
  nextCustomerId: 1,
  receiptMessage: "Thank you for your payment!",
};

const SettingsContext = createContext<SettingsContextType>({
  settings: defaultSettings,
  loading: true,
});

export const SettingsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState(defaultSettings);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onSnapshot(doc(db, "settings", "main"), (docSnap) => {
      if (docSnap.exists()) {
        setSettings({ ...defaultSettings, ...(docSnap.data() as any) });
      }
      setLoading(false);
    }, (error) => {
      console.error("SettingsContext snapshot error", error);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  return (
    <SettingsContext.Provider value={{ settings, loading }}>
      {children}
    </SettingsContext.Provider>
  );
};

export const useSettings = () => useContext(SettingsContext);
