"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toast } from "@/components/ui/use-toast"
import { CalendarIcon, Plus } from "lucide-react"
import { format } from "date-fns"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"
import { RequirePermission } from "@/components/RequirePermission"
import { getCategories, createCategory, getPaymentMethods, createPaymentMethod, createAsset, updateAsset } from "@/lib/accounts"
import { useUser } from "@/contexts/user-context"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"

interface AssetFormProps {
  onSubmit: (data: any) => void
  initialData?: any
  onCancel?: () => void
}

interface Category { id: string; name: string }
interface PaymentMethod { id: string; name: string }

export function AssetForm({ onSubmit, initialData, onCancel }: AssetFormProps) {
  const { user } = useUser();
  const [date, setDate] = useState<Date>(initialData?.date ? new Date(initialData.date) : new Date())
  const [loading, setLoading] = useState(false)
  const [amount, setAmount] = useState<string>(initialData?.amount ? String(initialData.amount) : initialData?.value ? String(initialData.value) : "")
  const [category, setCategory] = useState<string>(initialData?.category || "")
  const [categories, setCategories] = useState<Category[]>([])
  const [showCategoryDialog, setShowCategoryDialog] = useState(false)
  const [categoryInput, setCategoryInput] = useState("")
  const [paymentMethod, setPaymentMethod] = useState<string>(initialData?.paymentMethod || "")
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([])
  const [showPaymentDialog, setShowPaymentDialog] = useState(false)
  const [paymentInput, setPaymentInput] = useState("")
  const [description, setDescription] = useState(initialData?.description || "")
  const [notes, setNotes] = useState(initialData?.notes || "")
  // Asset-specific fields
  const [assetType, setAssetType] = useState<string>(initialData?.assetType || "")
  const [assetCode, setAssetCode] = useState<string>(initialData?.assetCode || "")
  const [location, setLocation] = useState<string>(initialData?.location || "")
  const [acquisitionDate, setAcquisitionDate] = useState<Date | null>(initialData?.acquisitionDate ? new Date(initialData.acquisitionDate) : null)
  const [usefulLife, setUsefulLife] = useState<string>(initialData?.usefulLife ? String(initialData.usefulLife) : "")
  const [depreciationMethod, setDepreciationMethod] = useState<string>(initialData?.depreciationMethod || "")
  const [salvageValue, setSalvageValue] = useState<string>(initialData?.salvageValue ? String(initialData.salvageValue) : "")
  const [status, setStatus] = useState<string>(initialData?.status || "active")
  const [showAssetTypeDialog, setShowAssetTypeDialog] = useState(false)
  const [assetTypeInput, setAssetTypeInput] = useState("")

  useEffect(() => {
    getCategories("asset").then((cats) => setCategories(cats as Category[]))
    getPaymentMethods().then((methods) => setPaymentMethods(methods as PaymentMethod[]))
    if (initialData) {
      setDate(initialData.date ? new Date(initialData.date) : new Date())
      setAmount(initialData.amount ? String(initialData.amount) : initialData.value ? String(initialData.value) : "")
      setCategory(initialData.category || "")
      setPaymentMethod(initialData.paymentMethod || "")
      setDescription(initialData.description || "")
      setNotes(initialData.notes || "")
      setAssetType(initialData.assetType || "")
      setAssetCode(initialData.assetCode || "")
      setLocation(initialData.location || "")
      setAcquisitionDate(initialData.acquisitionDate ? new Date(initialData.acquisitionDate) : null)
      setUsefulLife(initialData.usefulLife ? String(initialData.usefulLife) : "")
      setDepreciationMethod(initialData.depreciationMethod || "")
      setSalvageValue(initialData.salvageValue ? String(initialData.salvageValue) : "")
      setStatus(initialData.status || "active")
  }
  }, [initialData])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      const data = {
        date: date.toISOString(),
        value: Number(amount),
        category,
        paymentMethod,
        description,
        notes,
        createdBy: user?.id,
        assetType,
        assetCode,
        location,
        acquisitionDate: acquisitionDate ? acquisitionDate.toISOString() : undefined,
        usefulLife: usefulLife ? Number(usefulLife) : undefined,
        depreciationMethod,
        salvageValue: salvageValue ? Number(salvageValue) : undefined,
        status
      }
      if (initialData && initialData.id) {
        await updateAsset(Number(initialData.id), data)
        toast({ title: "Asset updated", description: "The asset has been successfully updated." })
      } else {
        await createAsset(data)
      toast({ title: "Asset added", description: "The asset has been successfully recorded." })
      }
      resetForm()
      onSubmit(data)
    } catch (err: any) {
      toast({ title: "Error", description: initialData ? "Failed to update asset." : "Failed to add asset.", variant: "destructive" })
      console.error('AssetForm: error', err)
    } finally {
      setLoading(false)
    }
  }

  const resetForm = () => {
    setDate(new Date())
    setAmount("")
    setCategory("")
    setPaymentMethod("")
    setDescription("")
    setNotes("")
    setAssetType("")
    setAssetCode("")
    setLocation("")
    setAcquisitionDate(null)
    setUsefulLife("")
    setDepreciationMethod("")
    setSalvageValue("")
    setStatus("active")
  }

  // Static options for asset
  const staticCategories: string[] = [
    "Cash & Equivalents",
    "Property & Equipment",
    "Investments",
    "Inventory",
    "Other"
  ]
  const staticAssetTypes: string[] = [
    "Current",
    "Fixed",
    "Intangible",
    "Other"
  ]
  const staticPaymentMethods: string[] = [
    "Cash",
    "Credit Card",
    "Bank Transfer",
    "UPI",
    "Cheque",
    "Other"
  ]
  // Merge static and dynamic options
  const allCategoryOptions = Array.from(new Map([
    ...staticCategories.map((cat: string) => [cat, { id: cat, name: cat }] as [string, Category]),
    ...categories.map((cat: Category) => [cat.name, cat] as [string, Category])
  ]).values())
  const allPaymentMethodOptions = Array.from(new Map([
    ...staticPaymentMethods.map((method: string) => [method, { id: method, name: method }] as [string, PaymentMethod]),
    ...paymentMethods.map((method: PaymentMethod) => [method.name, method] as [string, PaymentMethod])
  ]).values())
  const allAssetTypeOptions = [
    ...staticAssetTypes,
    ...(assetType && !staticAssetTypes.includes(assetType) ? [assetType] : [])
  ].filter(Boolean)

  return (
    <form onSubmit={handleSubmit} className="space-y-4 pt-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="date">Date</Label>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant={"outline"}
                className={cn("w-full justify-start text-left font-normal", !date && "text-muted-foreground")}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {date ? format(date, "PPP") : "Select date"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0">
              <Calendar mode="single" selected={date} onSelect={d => d && setDate(d)} initialFocus />
            </PopoverContent>
          </Popover>
        </div>
        <div className="space-y-2">
          <Label htmlFor="amount">Amount ($)</Label>
          <Input id="amount" type="number" step="0.01" min={0} value={amount} onChange={e => setAmount(e.target.value)} required />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="category">Category</Label>
          <div className="flex items-center gap-2">
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent>
                {allCategoryOptions.map((cat) => (
                  <SelectItem key={cat.id} value={cat.name}>{cat.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button type="button" size="icon" variant="outline" onClick={() => setShowCategoryDialog(true)}>
              <Plus className="h-4 w-4" />
            </Button>
          </div>
          <Dialog open={showCategoryDialog} onOpenChange={setShowCategoryDialog}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add New Category</DialogTitle>
                <DialogDescription>Enter a new asset category.</DialogDescription>
              </DialogHeader>
              <Input value={categoryInput} onChange={e => setCategoryInput(e.target.value)} placeholder="New category" />
              <div className="flex justify-end gap-2 pt-4">
                <Button variant="outline" onClick={() => setShowCategoryDialog(false)}>Cancel</Button>
                <Button onClick={async () => {
                  if (!categoryInput) return
                  try {
                    const cat = await createCategory({ name: categoryInput, type: "asset" }) as Category
                    setCategories([...categories, cat])
                    setCategory(cat.name)
                    setShowCategoryDialog(false)
                    setCategoryInput("")
                    toast({ title: "Category added" })
                  } catch {
                    toast({ title: "Error", description: "Failed to add category.", variant: "destructive" })
                  }
                }}>Add</Button>
            </div>
            </DialogContent>
          </Dialog>
        </div>
        <div className="space-y-2">
          <Label htmlFor="assetType">Asset Type</Label>
          <div className="flex items-center gap-2">
          <Select value={assetType} onValueChange={setAssetType}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select asset type" />
            </SelectTrigger>
            <SelectContent>
                {allAssetTypeOptions.map((type) => (
                  <SelectItem key={type} value={type}>{type}</SelectItem>
                ))}
            </SelectContent>
          </Select>
            <Button type="button" size="icon" variant="outline" onClick={() => setShowAssetTypeDialog(true)}>
              <Plus className="h-4 w-4" />
            </Button>
          </div>
          <Dialog open={showAssetTypeDialog} onOpenChange={setShowAssetTypeDialog}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add New Asset Type</DialogTitle>
                <DialogDescription>Enter a new asset type.</DialogDescription>
              </DialogHeader>
              <Input value={assetTypeInput} onChange={e => setAssetTypeInput(e.target.value)} placeholder="New asset type" />
              <div className="flex justify-end gap-2 pt-4">
                <Button variant="outline" onClick={() => setShowAssetTypeDialog(false)}>Cancel</Button>
                <Button onClick={() => {
                  if (!assetTypeInput) return
                  setAssetType(assetTypeInput)
                  setShowAssetTypeDialog(false)
                  setAssetTypeInput("")
                  toast({ title: "Asset type added" })
                }}>Add</Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="paymentMethod">Payment Method</Label>
        <div className="flex items-center gap-2">
          <Select value={paymentMethod} onValueChange={setPaymentMethod}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select payment method" />
            </SelectTrigger>
            <SelectContent>
              {allPaymentMethodOptions.map((method) => (
                <SelectItem key={method.id} value={method.name}>{method.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button type="button" size="icon" variant="outline" onClick={() => setShowPaymentDialog(true)}>
            <Plus className="h-4 w-4" />
          </Button>
        </div>
        <Dialog open={showPaymentDialog} onOpenChange={setShowPaymentDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New Payment Method</DialogTitle>
              <DialogDescription>Enter a new payment method.</DialogDescription>
            </DialogHeader>
            <Input value={paymentInput} onChange={e => setPaymentInput(e.target.value)} placeholder="New payment method" />
            <div className="flex justify-end gap-2 pt-4">
              <Button variant="outline" onClick={() => setShowPaymentDialog(false)}>Cancel</Button>
              <Button onClick={async () => {
                if (!paymentInput) return
                try {
                  const method = await createPaymentMethod({ name: paymentInput }) as PaymentMethod
                  setPaymentMethods([...paymentMethods, method])
                  setPaymentMethod(method.name)
                  setShowPaymentDialog(false)
                  setPaymentInput("")
                  toast({ title: "Payment method added" })
                } catch {
                  toast({ title: "Error", description: "Failed to add payment method.", variant: "destructive" })
                }
              }}>Add</Button>
          </div>
          </DialogContent>
        </Dialog>
      </div>
      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Textarea id="description" value={description} onChange={e => setDescription(e.target.value)} placeholder="Enter asset description" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="notes">Notes</Label>
        <Textarea id="notes" value={notes} onChange={e => setNotes(e.target.value)} placeholder="Enter any additional notes" />
      </div>
      <div className="flex justify-end space-x-2 pt-4">
        <Button variant="outline" type="button" onClick={onCancel ? onCancel : onSubmit}>
          Cancel
        </Button>
        <RequirePermission permission="edit_accounts" mode="disable">
          <Button type="submit" disabled={loading}>
            {loading ? (initialData ? "Saving..." : "Saving...") : (initialData ? "Save Changes" : "Save Asset")}
          </Button>
        </RequirePermission>
      </div>
    </form>
  )
} 