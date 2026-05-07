import { useEffect, useState } from "react";
import { getBillingSettings, getSettings } from "@/lib/settings";

export interface HotelInfo {
  name: string;
  address: string;
  phone: string;
  email: string;
  website?: string;
}

export interface PaymentSettings {
  acceptedPaymentMethods: string[];
  taxRate: number;
  additionalFees: { name: string; amount: number; type: string }[];
  invoicePrefix: string;
  invoiceFooter: string;
}

export interface AppSettings {
  payments: PaymentSettings;
  hotelInfo: HotelInfo;
}

export interface BillingSettings {
  acceptedPaymentMethods: [];
  taxRate: number;
  additionalFees: { name: string; amount: number; type: string }[];
  invoicePrefix: string;
  invoiceFooter: string;
  hotelInfo: any;
}

export function useBillingSettings() {
  const [billing, setBilling] = useState<BillingSettings >({
    acceptedPaymentMethods: [],
    taxRate: 0,
    additionalFees: [],
    invoicePrefix: '',
    invoiceFooter: '',
    hotelInfo: {},
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    getBillingSettings().then((data: any) => {
      if (mounted) {
        setBilling({
          ...data,
          acceptedPaymentMethods: JSON.parse(data.acceptedPaymentMethods),
        });
        setLoading(false);
      }
    }).catch((err: any) => {
      if (mounted) {
        setError(err?.message || "Failed to load billing settings");
        setLoading(false);
      }
    });
    return () => { mounted = false };
  }, []);

  return { billing, loading, error };
} 