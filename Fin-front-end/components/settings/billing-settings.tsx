import { useEffect, useState } from "react";
import { RequirePermission } from "../RequirePermission";
import { Button } from "../ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "../ui/card";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Textarea } from "../ui/textarea";
import { getBillingSettings, updateBillingSettings } from "@/lib/settings";
import { toast } from "../ui/use-toast";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { currencies } from "@/data/countries-and-currencies";

// Add a type for additional fees
interface AdditionalFee {
  name: string;
  amount: number;
}

// Add a type for billing state
interface BillingState {
  acceptedPaymentMethods: string[];
  taxRate: number;
  additionalFees: AdditionalFee[];
  invoicePrefix: string;
  invoiceFooter: string;
  currency: string;
}

export default function BillingSettings() {
  const [billing, setBilling] = useState<BillingState>({
    acceptedPaymentMethods: [],
    taxRate: 0,
    additionalFees: [],
    invoicePrefix: "",
    invoiceFooter: "",
    currency: "PKR",
  });
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(false);
  const [additionalFees, setAdditionalFees] = useState<AdditionalFee[]>([]);
  const [addingNewFee, setAddingNewFee] = useState(false);

  const [acceptedPaymentMethodsInput, setAcceptedPaymentMethodsInput] =
    useState("");

  useEffect(() => {
  setLoading(true);
  getBillingSettings()
    .then((billingSettings) => {
      if (billingSettings) {
        // Safely parse with defaults if fields are missing
        const parsedPaymentMethods = billingSettings.acceptedPaymentMethods 
          ? JSON.parse(billingSettings.acceptedPaymentMethods) 
          : [];
        
        const parsedAdditionalFees = billingSettings.additionalFees 
          ? JSON.parse(billingSettings.additionalFees) 
          : [];

        setBilling({
          acceptedPaymentMethods: parsedPaymentMethods,
          taxRate: billingSettings.taxRate || 0,
          additionalFees: parsedAdditionalFees,
          invoicePrefix: billingSettings.invoicePrefix || "",
          invoiceFooter: billingSettings.invoiceFooter || "",
          currency: billingSettings.currency || "PKR",
        });
        
        setAcceptedPaymentMethodsInput(parsedPaymentMethods.join(", "));
        setAdditionalFees(parsedAdditionalFees);
      } else {
        // Use default values if no settings exist
        toast({
          title: "Info",
          description: "No billing settings found, using defaults",
        });
      }
    })
    .catch((error) => {
      console.error(error);
      toast({
        title: "Error",
        description: "Failed to load billing settings",
        variant: "destructive",
      });
    })
    .finally(() => {
      setLoading(false);
    });
}, []);

  const handleBillingChange = (e: any) => {
    const { name, value } = e.target;
    setBilling((prev) => ({ ...prev, [name]: value }));
  };
  const handlePaymentMethodsInputChange = (e: any) => {
    setAcceptedPaymentMethodsInput(e.target.value);
  };
  const handleAdditionalFeesChange = (
    idx: number,
    field: string,
    value: any
  ) => {
    
    setAdditionalFees((prev) => [
      ...prev.slice(0, idx),
      { ...prev[idx], [field]: value },
      ...prev.slice(idx + 1),
    ]);

    setBilling((prev) => ({
      ...prev,
      additionalFees: additionalFees
    }));
    console.log(additionalFees)
  };
  const handleAddFee = () => {
    setAdditionalFees((prev) => [
      ...prev,
      { name: "", amount: 0, type: "fixed" },
    ]);
  
    setBilling((prev) => ({
      ...prev,
      additionalFees: [
        ...prev.additionalFees,
        { name: "", amount: 0, type: "fixed" },
      ],
    }));
  };
  const handleRemoveFee = (idx: number) => {
    setAdditionalFees((prev) => [
      ...prev.slice(0, idx),
      ...prev.slice(idx + 1),
    ]);
    setBilling((prev) => ({
      ...prev,
      additionalFees: additionalFees
    }));
  };
  const handleSaveBilling = async () => {
    console.log("cliking")
    setSaving(true);
    try {
      const currencySymbol = currencies.find(c => c.code === billing.currency)?.symbol;
      localStorage.setItem('currency', currencySymbol || "$");
      await updateBillingSettings({
        ...billing,
        acceptedPaymentMethods: JSON.stringify(
          acceptedPaymentMethodsInput
            .split(",")
            .map((m: string) => m.trim())
            .filter(Boolean)
        ),
        additionalFees: JSON.stringify(billing.additionalFees),
      });
      toast({ title: "Saved", description: "Billing settings updated" });
    } catch {
      toast({
        title: "Error",
        description: "Failed to save billing settings",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };
  return (
    <div>
      <Card>
        <CardHeader>
          <CardTitle>Billing & Payment Settings</CardTitle>
          <CardDescription>
            Configure accepted payment methods, tax, fees, and invoice details
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Accepted Payment Methods (comma separated)</Label>
            <input
              name="acceptedPaymentMethods"
              type="text"
              value={acceptedPaymentMethodsInput}
              onChange={handlePaymentMethodsInputChange}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            />
          </div>
          <div className="space-y-2">
            <Label>Currency</Label>
            <Select name="currency" value={billing.currency} onValueChange={(value) => setBilling({ ...billing, currency: value })}>
              <SelectTrigger id="currency" >
                <SelectValue placeholder="Select currency" />
              </SelectTrigger>
              <SelectContent>
                {currencies.map((currency) => (
                  <SelectItem key={currency.code} value={currency.code}>
                    {currency.name} {currency.code}
                  </SelectItem>
                ))}
              </SelectContent>
              </Select>
          </div>
          <div className="space-y-2">
            <Label>Tax Rate (%)</Label>
            <Input
              name="taxRate"
              type="number"
              value={billing.taxRate}
              onChange={handleBillingChange}
            />
          </div>
          <div className="space-y-2">
            <Label>Additional Fees</Label>
            {additionalFees.length > 0 && additionalFees.map && additionalFees.map((fee: any, idx: number) => (
              <div key={idx} className="flex gap-2 mb-2">
                <Input
                  placeholder="Name"
                  value={fee.name}
                  onChange={(e) =>
                    handleAdditionalFeesChange(idx, "name", e.target.value)
                  }
                />
                <Input
                  placeholder="Amount"
                  type="number"
                  value={fee.amount}
                  onChange={(e) =>
                    handleAdditionalFeesChange(idx, "amount", e.target.value)
                  }
                />
               
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => handleRemoveFee(idx)}
                >
                  Remove
                </Button>
              </div>
            ))}
            <Button variant="outline" size="sm" onClick={handleAddFee}>
              Add Fee
            </Button>
          </div>
          <div className="space-y-2">
            <Label>Invoice Prefix</Label>
            <Input
              name="invoicePrefix"
              value={billing.invoicePrefix}
              onChange={handleBillingChange}
            />
          </div>
          <div className="space-y-2">
            <Label>Invoice Footer</Label>
            <Textarea
              name="invoiceFooter"
              value={billing.invoiceFooter}
              onChange={handleBillingChange}
            />
          </div>
        </CardContent>
        <CardFooter>
          <RequirePermission permission="edit_settings" mode="disable">
            <Button onClick={handleSaveBilling}>Save Settings</Button>
          </RequirePermission>
        </CardFooter>
      </Card>
    </div>
  );
}
