"use client"

import { Button } from "@/components/ui/button"
import { Eye, Edit, Trash } from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { deleteExpense } from '@/lib/accounts'
import { toast } from "@/components/ui/use-toast"
import { DateRange } from 'react-day-picker'
import { addDays } from 'date-fns'
import { useState } from "react"
import type { Transaction } from './accounts-dashboard'
import { format } from "date-fns"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { RequirePermission } from "../RequirePermission"

export function TransactionTable({ expenses, onEdit, onView, onDelete, deleteLoading }: {
  expenses: Transaction[];
  onEdit: (expense: Transaction) => void;
  onView: (expense: Transaction) => void;
  onDelete: (expense: Transaction) => void;
  deleteLoading: boolean;
}) {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null)
  // Section-specific date filter state
  const [dateRange, setDateRange] = useState<DateRange | undefined>({
    from: undefined,
    to: undefined
  })
  // Filtered transactions
  const filteredExpenses = dateRange && dateRange.from && dateRange.to
    ? expenses.filter(exp => {
        const expDate = new Date(exp.date)
        return expDate >= dateRange.from! && expDate <= addDays(dateRange.to!, 1)
      })
    : expenses
  // Pagination state
  const [page, setPage] = useState(1)
  const pageSize = 10
  const totalPages = Math.ceil(filteredExpenses.length / pageSize)
  const paginatedExpenses = filteredExpenses.slice((page - 1) * pageSize, page * pageSize)
  return (
    <div className="rounded-md border">
      {/* Section-specific date filter UI */}
      <div className="flex items-center gap-2 p-2">
        <span className="font-medium">Filter by date:</span>
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" size="sm">
              {dateRange?.from ? format(dateRange.from, 'MMM d, yyyy') : 'From'}
              {dateRange?.to ? ` - ${format(dateRange.to, 'MMM d, yyyy')}` : ''}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0">
            <Calendar
              mode="range"
              selected={dateRange}
              onSelect={setDateRange}
              numberOfMonths={2}
              initialFocus
            />
          </PopoverContent>
        </Popover>
        <Button size="sm" variant="outline" onClick={() => setDateRange({ from: undefined, to: undefined })}>Clear</Button>
      </div>
      <table className="w-full">
        <thead>
          <tr className="border-b bg-muted/50">
            <th className="p-2 text-left font-medium">Date</th>
            <th className="p-2 text-left font-medium">Category</th>
            <th className="p-2 text-left font-medium">Amount</th>
            <th className="p-2 text-left font-medium">Payment Method</th>
            <th className="p-2 text-left font-medium">Actions</th>
          </tr>
        </thead>
        <tbody>
          {paginatedExpenses.map((expense: Transaction) => (
            <tr key={expense.id} className="border-b">
              <td className="p-2">{expense.date ? format(new Date(expense.date), "yyyy-MM-dd") : ""}</td>
              <td className="p-2">{expense.category}</td>
              <td className="p-2">{typeof expense.value !== 'undefined' ? expense.value : expense.amount}</td>
              <td className="p-2">{expense.paymentMethod || "-"}</td>
              <td className="p-2">
                <div className="flex space-x-1">
                  <RequirePermission permission="view_accounts">
                    <Button variant="ghost" size="icon" onClick={() => onView(expense)}>
                    <Eye className="h-4 w-4" />
                  </Button>
                  </RequirePermission>
                  <RequirePermission permission="edit_accounts">
                    <Button variant="ghost" size="icon" onClick={() => onEdit(expense)}>
                    <Edit className="h-4 w-4" />
                  </Button>
                  </RequirePermission>
                  <RequirePermission permission="delete_accounts">
                    <Button variant="ghost" size="icon" onClick={() => { setSelectedTransaction(expense); setShowDeleteConfirm(true); }}>
                    <Trash className="h-4 w-4" />
                  </Button>
                  </RequirePermission>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {/* Pagination Controls */}
      <div className="flex items-center justify-between p-2 border-t bg-muted/50">
        <span className="text-sm">Page {page} of {totalPages || 1}</span>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>
            <ChevronLeft className="h-4 w-4" /> Prev
          </Button>
          <Button size="sm" variant="outline" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages || totalPages === 0}>
            Next <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
      <Dialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Confirmation</DialogTitle>
            <DialogDescription>Are you sure you want to delete this record? This action cannot be undone.</DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2 pt-4">
            <Button variant="outline" onClick={() => setShowDeleteConfirm(false)}>Cancel</Button>
            <RequirePermission permission="delete_accounts">
              <Button variant="destructive" disabled={deleteLoading} onClick={async () => {
              if (selectedTransaction) {
                onDelete(selectedTransaction)
                setShowDeleteConfirm(false)
              }
            }}>{deleteLoading ? 'Deleting...' : 'Delete'}</Button>
            </RequirePermission>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
