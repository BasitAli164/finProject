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
import { getCategories, createCategory, createOwnerEquity } from "@/lib/accounts"
import { useUser } from "@/contexts/user-context"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { getPaymentMethods, createPaymentMethod } from "@/lib/accounts";

interface OwnerEquityFormProps {
  onSubmit: (data?: any) => void
  initialData?: any
  onCancel?: () => void
}

interface Category { id: string; name: string }

export function OwnerEquityForm({ onSubmit, initialData, onCancel }: OwnerEquityFormProps) {
  const { user } = useUser ? useUser() : { user: undefined };
  const [date, setDate] = useState<Date>(initialData?.date ? new Date(initialData.date) : new Date())
  const [amount, setAmount] = useState<string>(initialData?.amount ? String(initialData.amount) : "")
  const [category, setCategory] = useState<string>(initialData?.category || "")
  const [categories, setCategories] = useState<Category[]>([])
  const [showCategoryDialog, setShowCategoryDialog] = useState(false)
  const [categoryInput, setCategoryInput] = useState("")
  const [categoryError, setCategoryError] = useState("")
  const [description, setDescription] = useState(initialData?.description || "")
  const [notes, setNotes] = useState(initialData?.notes || "")
  const [loading, setLoading] = useState(false)
  const [paymentMethod, setPaymentMethod] = useState<string>(initialData?.paymentMethod || "");
  const [paymentMethods, setPaymentMethods] = useState<{ id: string; name: string }[]>([]);
  const [showPaymentDialog, setShowPaymentDialog] = useState(false);
  const [paymentInput, setPaymentInput] = useState("");

  // Static categories for owner's equity
  const staticCategories: string[] = [
    "Capital",
    "Retained Earnings",
    "Shareholder Contribution",
    "Other"
  ]

  useEffect(() => {
    getCategories("equity").then((data) => {
      let cats = (data || []) as Category[]
      if (initialData && initialData.category && !cats.some(c => c.name === initialData.category)) {
        cats = [...cats, { id: "custom", name: initialData.category }]
      }
      setCategories(cats)
      if (initialData && initialData.category && !category) {
        setCategory(initialData.category)
      }
    })
    if (initialData) {
      setDate(initialData.date ? new Date(initialData.date) : new Date())
      setAmount(initialData.amount ? String(initialData.amount) : "")
      setDescription(initialData.description || "")
      setNotes(initialData.notes || "")
    }
  }, [initialData])

  useEffect(() => {
    getPaymentMethods().then((methods) => setPaymentMethods(methods as { id: string; name: string }[]));
    setPaymentMethod(initialData?.paymentMethod || "");
  }, [initialData]);

  const resetForm = () => {
    setDate(new Date())
    setAmount("")
    setCategory("")
    setDescription("")
    setNotes("")
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      let result;
      if (initialData && initialData.id) {
        // Editing existing record
        result = await import('@/lib/accounts').then(mod => mod.updateOwnerEquity(Number(initialData.id), {
          date: date.toISOString(),
          amount: Number(amount),
          category,
          description,
          notes,
          paymentMethod,
          createdBy: user?.id
        }));
      } else {
        // Creating new record
        result = await createOwnerEquity({
          date: date.toISOString(),
          amount: Number(amount),
          category,
          description,
          notes,
          paymentMethod,
          createdBy: user?.id
        });
      }
      console.log('Owner Equity saved:', result);
      toast({ title: `Owner's equity ${initialData ? 'updated' : 'added'}`, description: `The owner's equity has been successfully ${initialData ? 'updated' : 'recorded'}.` })
      resetForm()
      onSubmit(result)
    } catch (err) {
      toast({ title: "Error", description: initialData ? "Failed to update owner's equity." : "Failed to add owner's equity.", variant: "destructive" })
    } finally {
      setLoading(false)
    }
  }

  // For category options:
  const allCategoryOptions = Array.from(new Map([
    ...staticCategories.map(cat => [cat, { id: cat, name: cat }] as [string, Category]),
    ...categories.map(cat => [cat.name, cat] as [string, Category])
  ]).values())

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
              <SelectTrigger className="w-full min-w-[180px]">
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent>
                {allCategoryOptions.map((cat) => (
                  <SelectItem key={cat.name} value={cat.name}>{cat.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button type="button" size="icon" variant="outline" onClick={() => { setShowCategoryDialog(true); setCategoryInput(""); setCategoryError("") }}>
              <Plus className="h-4 w-4" />
            </Button>
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="paymentMethod">Payment Method</Label>
          <div className="flex items-center gap-2">
            <Select value={paymentMethod} onValueChange={setPaymentMethod}>
              <SelectTrigger id="paymentMethod">
                <SelectValue placeholder="Select payment method" />
              </SelectTrigger>
              <SelectContent>
                {paymentMethods.map((method) => (
                  <SelectItem key={method.id} value={method.name}>{method.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button type="button" size="icon" variant="outline" onClick={() => { setShowPaymentDialog(true); setPaymentInput(""); }}>
              <Plus className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Textarea id="description" value={description} onChange={e => setDescription(e.target.value)} placeholder="Enter equity description (optional)" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="notes">Additional Notes</Label>
        <Textarea id="notes" value={notes} onChange={e => setNotes(e.target.value)} placeholder="Enter any additional notes (optional)" />
      </div>
      <div className="flex justify-end space-x-2 pt-4">
        <Button variant="outline" type="button" onClick={() => { resetForm(); onCancel ? onCancel() : onSubmit(); }}>
          Cancel
        </Button>
        <RequirePermission permission="edit_accounts" mode="disable">
          <Button type="submit" disabled={loading}>
            {loading ? "Saving..." : "Save Owner's Equity"}
          </Button>
        </RequirePermission>
      </div>
      {/* Category Dialog */}
      <Dialog open={showCategoryDialog} onOpenChange={setShowCategoryDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add New Category</DialogTitle>
          </DialogHeader>
          <Input
            value={categoryInput}
            onChange={e => { setCategoryInput(e.target.value); setCategoryError("") }}
            placeholder="Enter new category"
            autoFocus
          />
          {categoryError && <div className="text-red-500 text-sm pt-1">{categoryError}</div>}
          <DialogFooter className="pt-4 flex gap-2">
            <Button type="button" variant="outline" onClick={() => setShowCategoryDialog(false)}>Cancel</Button>
            <Button type="button" onClick={async () => {
              const exists = allCategoryOptions.some(cat => cat.name.toLowerCase() === categoryInput.trim().toLowerCase())
              if (!categoryInput.trim()) {
                setCategoryError("Category name is required")
                return
              }
              if (exists) {
                setCategoryError("Already exists, try a new one")
                return
              }
              const cat = await createCategory({ name: categoryInput.trim(), type: "equity" }) as unknown as Category
              setCategories(prev => [...prev, cat])
              setCategory(cat.name)
              setShowCategoryDialog(false)
              setCategoryInput("")
              toast({ title: "Category added" })
            }}>Add</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {/* Payment Method Dialog */}
      <Dialog open={showPaymentDialog} onOpenChange={setShowPaymentDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add New Payment Method</DialogTitle>
          </DialogHeader>
          <Input
            value={paymentInput}
            onChange={e => setPaymentInput(e.target.value)}
            placeholder="Enter new payment method"
            autoFocus
          />
          <div className="flex justify-end gap-2 pt-4">
            <Button variant="outline" onClick={() => setShowPaymentDialog(false)}>Cancel</Button>
            <Button
              onClick={async () => {
                if (!paymentInput.trim()) return;
                const method = await createPaymentMethod({ name: paymentInput.trim() }) as { id: string; name: string };
                setPaymentMethods((prev: { id: string; name: string }[]) => [...prev, method]);
                setPaymentMethod(method.name);
                setShowPaymentDialog(false);
              }}
            >Add</Button>
          </div>
        </DialogContent>
      </Dialog>
    </form>
  )
} 