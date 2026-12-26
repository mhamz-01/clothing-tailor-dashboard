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
import { NewOrderSummary } from "@/components/tailor-shared/save-as-new-dialog"
import { Button } from "@/components/ui/button"
import type { NewOrderDetails } from "@/types/order-history"

interface PrintSaveDialogProps {
  open: boolean
  // Set when an old order is open on the sheet: what it would be saved as.
  newOrder: NewOrderDetails | null
  onCancel: () => void
  onPrintOnly: () => void
  onSaveAndPrint: () => void
}

// Asked by the Print button when the order on screen isn't saved yet.
export function PrintSaveDialog({ open, newOrder, onCancel, onPrintOnly, onSaveAndPrint }: PrintSaveDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={(next) => !next && onCancel()}>
      <AlertDialogContent className="w-full max-w-md gap-3 rounded-[10px] border border-[#DDD8CC] bg-white p-5 shadow-xl">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-[16px] font-bold text-[#1B2233]">{newOrder ? "Save this as a new order too?" : "Do you want to save this too?"}</AlertDialogTitle>
          <AlertDialogDescription className="text-[13px] text-[#565D70]">
            {newOrder
              ? `Record ${newOrder.openedRecordNo} stays as it is. If you save, the sheet is saved as:`
              : "This order isn't saved yet. Saving adds it as a new record."}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {newOrder && <NewOrderSummary order={newOrder} />}
        <AlertDialogFooter className="gap-2">
          <AlertDialogCancel className="h-9">Cancel</AlertDialogCancel>
          <Button type="button" variant="outline" className="h-9" onClick={onPrintOnly}>
            Print only
          </Button>
          <Button type="button" className="h-9" onClick={onSaveAndPrint}>
            Print and Save
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
