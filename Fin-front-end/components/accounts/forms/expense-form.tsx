"use client"

import type React from "react"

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
import { getCategories, createCategory, getPaymentMethods, createPaymentMethod, createExpense, updateExpense } from "@/lib/accounts"
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
  DialogClose
} from "@/components/ui/dialog"
import { useUser } from "@/contexts/user-context"

interface ExpenseFormProps {
  onSubmit: (data: any) => void
  initialData?: any
  onCancel?: () => void
}

interface Category { id: string; name: string }
interface PaymentMethod { id: string; name: string }

export function ExpenseForm({ onSubmit, initialData, onCancel }: ExpenseFormProps) {
  const { user } = useUser();
  const [date, setDate] = useState<Date>(initialData?.date ? new Date(initialData.date) : new Date())
  const [loading, setLoading] = useState(false)
  const [amount, setAmount] = useState<string>(initialData?.amount ? String(initialData.amount) : "")
  const [category, setCategory] = useState<string>(initialData?.category || "")
  const [categories, setCategories] = useState<Category[]>([])
  const [showCategoryDialog, setShowCategoryDialog] = useState(false)
  const [categoryInput, setCategoryInput] = useState("")
  const [categoryError, setCategoryError] = useState("")
  const [paymentMethod, setPaymentMethod] = useState<string>(initialData?.paymentMethod || "")
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([])
  const [showPaymentDialog, setShowPaymentDialog] = useState(false)
  const [paymentInput, setPaymentInput] = useState("")
  const [paymentError, setPaymentError] = useState("")
  const [description, setDescription] = useState(initialData?.description || "")
  const [notes, setNotes] = useState(initialData?.notes || "")

  // Static categories and payment methods for expenses
  const staticCategories: string[] = [
    "Utilities",
    "Payroll",
    "Supplies",
    "Maintenance",
    "Marketing",
    "Taxes",
    "Insurance",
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

  useEffect(() => {
    getCategories("expense").then((data) => {
      let cats = (data || []) as Category[]
      if (initialData && initialData.category && !cats.some(c => c.name === initialData.category)) {
        cats = [...cats, { id: "custom", name: initialData.category }]
      }
      setCategories(cats)
    })
    getPaymentMethods().then((data) => {
      let methods = (data || []) as PaymentMethod[]
      if (initialData && initialData.paymentMethod && !methods.some(m => m.name === initialData.paymentMethod)) {
        methods = [...methods, { id: "custom", name: initialData.paymentMethod }]
      }
      setPaymentMethods(methods)
    })
    if (initialData) {
      setDate(initialData.date ? new Date(initialData.date) : new Date())
      setAmount(initialData.amount ? String(initialData.amount) : "")
      setCategory(initialData.category || "")
      setPaymentMethod(initialData.paymentMethod || "")
      setDescription(initialData.description || "")
      setNotes(initialData.notes || "")
    }
  }, [initialData])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      if (initialData && initialData.id) {
        // EDIT MODE
        await updateExpense(Number(initialData.id), {
          date: date.toISOString(),
          amount: Number(amount),
          category,
          paymentMethod,
          description,
          notes,
          createdBy: user?.id
        });
        toast({ title: 'Expense updated', description: 'The expense has been successfully updated.' });
      } else {
        // CREATE MODE
        await createExpense({
          date: date.toISOString(),
          amount: Number(amount),
          category,
          paymentMethod,
          description,
          notes,
          createdBy: user?.id
        });
        toast({ title: 'Expense added', description: 'The expense has been successfully recorded.' });
      }
      resetForm();
      onSubmit({
        date: date.toISOString(),
        amount: Number(amount),
        category,
        paymentMethod,
        description,
        notes,
        createdBy: user?.id
      });
    } catch (err) {
      toast({ title: 'Error', description: initialData ? 'Failed to update expense.' : 'Failed to add expense.', variant: 'destructive' });
      console.error('ExpenseForm: error', err);
    } finally {
      setLoading(false);
    }
  }

  // For category options:
  const allCategoryOptions = Array.from(new Map([
    ...staticCategories.map((cat: string) => [cat, { id: cat, name: cat }] as [string, Category]),
    ...categories.map((cat: Category) => [cat.name, cat] as [string, Category])
  ]).values())

  // For payment method options:
  const allPaymentMethodOptions = Array.from(new Map([
    ...staticPaymentMethods.map((method: string) => [method, { id: method, name: method }] as [string, PaymentMethod]),
    ...paymentMethods.map((method: PaymentMethod) => [method.name, method] as [string, PaymentMethod])
  ]).values())

  const resetForm = () => {
    setDate(new Date())
    setAmount("")
    setCategory("")
    setPaymentMethod("")
    setDescription("")
    setNotes("")
  }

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
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select payment method" />
              </SelectTrigger>
              <SelectContent>
                {allPaymentMethodOptions.map((method) => (
                  <SelectItem key={method.name} value={method.name}>{method.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button type="button" size="icon" variant="outline" onClick={() => { setShowPaymentDialog(true); setPaymentInput(""); setPaymentError("") }}>
              <Plus className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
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
              const cat = await createCategory({ name: categoryInput.trim(), type: "expense" }) as Category
              setCategories(prevCategories => [...prevCategories, cat])
              setCategory(cat.name)
              setShowCategoryDialog(false)
              setCategoryInput("")
              toast({ title: "Category added" })
            }}>Add</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={showPaymentDialog} onOpenChange={setShowPaymentDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add New Payment Method</DialogTitle>
          </DialogHeader>
          <Input
            value={paymentInput}
            onChange={e => { setPaymentInput(e.target.value); setPaymentError("") }}
            placeholder="Enter new payment method"
            autoFocus
          />
          {paymentError && <div className="text-red-500 text-sm pt-1">{paymentError}</div>}
          <DialogFooter className="pt-4 flex gap-2">
            <Button type="button" variant="outline" onClick={() => setShowPaymentDialog(false)}>Cancel</Button>
            <Button type="button" onClick={async () => {
              const exists = allPaymentMethodOptions.some(method => method.name.toLowerCase() === paymentInput.trim().toLowerCase())
              if (!paymentInput.trim()) {
                setPaymentError("Payment method is required")
                return
              }
              if (exists) {
                setPaymentError("Already exists, try a new one")
                return
              }
              const method = await createPaymentMethod({ name: paymentInput.trim() }) as PaymentMethod
              setPaymentMethods(prevMethods => [...prevMethods, method])
              setPaymentMethod(method.name)
              setShowPaymentDialog(false)
              setPaymentInput("")
              toast({ title: "Payment method added" })
            }}>Add</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Textarea id="description" value={description} onChange={e => setDescription(e.target.value)} placeholder="Enter expense description (optional)" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="notes">Additional Notes</Label>
        <Textarea id="notes" value={notes} onChange={e => setNotes(e.target.value)} placeholder="Enter any additional notes (optional)" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="receipt">Receipt Upload</Label>
        <Input id="receipt" type="file" />
      </div>
      <div className="flex justify-end space-x-2 pt-4">
        <Button variant="outline" type="button" onClick={() => { resetForm(); onCancel ? onCancel() : onSubmit({}); }}>
          Cancel
        </Button>
        <RequirePermission permission="edit_accounts" mode="disable">
          <Button type="submit" disabled={loading}>
            {loading ? "Saving..." : initialData && initialData.id ? "Update Expense" : "Save Expense"}
          </Button>
        </RequirePermission>
      </div>
    </form>
  )
}
