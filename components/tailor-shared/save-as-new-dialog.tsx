"use client"

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { formatDueDate } from "@/lib/utils/date"
import type { NewOrderDetails } from "@/types/order-history"

function formatAmount(value: number): string {
  return `Rs ${value.toLocaleString("en-US", { maximumFractionDigits: 2 })}`
}

// Book Date, Record No. and amounts the new order will be saved with.
export function NewOrderSummary({ order }: { order: NewOrderDetails }) {
  const main = [
    { label: "Book Date", value: formatDueDate(order.bookDate) },
    { label: "Record No.", value: order.recordNo ?? "…" },
  ]
  const rest = [
    { label: "Delivery Date", value: formatDueDate(order.deliveryDate) },
    { label: "Total", value: formatAmount(order.total) },
    { label: "Advance", value: formatAmount(order.advance) },
    { label: "Balance", value: formatAmount(order.balance) },
  ]
  return (
    <>
      <dl className="grid grid-cols-2 gap-x-6 rounded-md border border-[#DDD8CC] bg-[#F7F4EC] px-3.5 py-2.5 text-[#1B2233] tabular-nums">
      {main.map(({ label, value }) => (
        <div key={label} className="pb-2">
          <dt className="text-[12px] font-semibold text-[#565D70]">{label}</dt>
          <dd className="text-[18px] font-bold">{value}</dd>
        </div>
      ))}
      {rest.map(({ label, value }) => (
        <div key={label} className="flex items-baseline justify-between gap-2 border-t border-[#E3DCCB] py-1.5">
          <dt className="text-[12px] font-semibold text-[#565D70]">{label}</dt>
          <dd className="text-[13px] font-bold">{value}</dd>
        </div>
      ))}
      </dl>
      {order.clearedAdvance > 0 && (
        <p className="text-[12px] font-semibold text-[#8A5A0B]">
          The old advance of {formatAmount(order.clearedAdvance)} is not carried over. If a new advance was paid, cancel and type it in
          the Advance box.
        </p>
      )}
    </>
  )
}

interface SaveAsNewDialogProps {
  open: boolean
  order: NewOrderDetails | null
  onCancel: () => void
  onConfirm: () => void
}

// Asked by Save when an old order is open on the sheet: saving never changes the
// old order, it files a new one.
export function SaveAsNewDialog({ open, order, onCancel, onConfirm }: SaveAsNewDialogProps) {
  return (
    <AlertDialog open={open && order !== null} onOpenChange={(next) => !next && onCancel()}>
      <AlertDialogContent className="w-full max-w-md gap-3 rounded-[10px] border border-[#DDD8CC] bg-white p-5 shadow-xl">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-[16px] font-bold text-[#1B2233]">Save this as a new order?</AlertDialogTitle>
          <AlertDialogDescription className="text-[13px] text-[#565D70]">
            Record {order?.openedRecordNo} stays as it is. The sheet is saved as:
          </AlertDialogDescription>
        </AlertDialogHeader>
        {order && <NewOrderSummary order={order} />}
        <AlertDialogFooter className="gap-2">
          <AlertDialogCancel className="h-9">Cancel</AlertDialogCancel>
          <Button type="button" className="h-9" onClick={onConfirm}>
            Save as new
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
