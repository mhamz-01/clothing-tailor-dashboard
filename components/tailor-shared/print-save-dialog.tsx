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
import type { PrintChoice } from "@/hooks/garment-order/use-print-with-save"
import type { NewOrderDetails } from "@/types/order-history"

interface PrintSaveDialogProps {
  open: boolean
  // The order on screen is already saved, so only what to print is asked.
  saved: boolean
  choice: PrintChoice
  onChoose: (choice: PrintChoice) => void
  // Set when an old order is open on the sheet: what it would be saved as.
  newOrder: NewOrderDetails | null
  onCancel: () => void
  onPrintOnly: () => void
  onSaveAndPrint: () => void
}

const CHOICES: { value: PrintChoice; label: string; hint: string }[] = [
  { value: "sheet", label: "Order sheet", hint: "For the tailor" },
  { value: "receipt", label: "Receipt", hint: "For the client" },
  { value: "both", label: "Both", hint: "2 pages, one print" },
]

function PageIcon({ choice, x = 0 }: { choice: "sheet" | "receipt"; x?: number }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <rect x="1" y="1" width="22" height="30" rx="2" fill="white" />
      {choice === "sheet" ? <path d="M5 6h14M5 11h5v15H5zM14 12h5M14 18h5M14 24h5" /> : <path d="M9 6h6M5 12h14M5 16h14M5 20h14M5 25h14v2H5z" />}
    </g>
  )
}

function ChoiceIcon({ choice }: { choice: PrintChoice }) {
  return (
    <svg aria-hidden width={choice === "both" ? 54 : 24} height="32" viewBox={choice === "both" ? "0 0 54 32" : "0 0 24 32"} fill="none" stroke="#1F2A44" strokeWidth="1.5">
      <PageIcon choice={choice === "receipt" ? "receipt" : "sheet"} />
      {choice === "both" && <PageIcon choice="receipt" x={30} />}
    </svg>
  )
}

// Opened by the Print button: what to print and, for an unsaved order, whether
// to save it too.
export function PrintSaveDialog({ open, saved, choice, onChoose, newOrder, onCancel, onPrintOnly, onSaveAndPrint }: PrintSaveDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={(next) => !next && onCancel()}>
      <AlertDialogContent className="w-full max-w-md gap-4 rounded-[10px] border border-[#DDD8CC] bg-white p-5 shadow-xl">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-[16px] font-bold text-[#1B2233]">What do you want to print?</AlertDialogTitle>
          <AlertDialogDescription className="sr-only">Choose the order sheet, the receipt or both.</AlertDialogDescription>
        </AlertDialogHeader>

        <div role="radiogroup" aria-label="What to print" className="grid grid-cols-3 gap-2">
          {CHOICES.map((option) => (
            <label
              key={option.value}
              className="flex cursor-pointer flex-col items-center rounded-[8px] border-2 border-[#DDD8CC] px-2 py-3 text-center hover:bg-[#F7F5EF] has-checked:border-[#1F2A44] has-checked:bg-[#E8EDF7] has-focus-visible:ring-2 has-focus-visible:ring-[#1F2A44]/40"
            >
              <input type="radio" name="print-choice" value={option.value} checked={choice === option.value} onChange={() => onChoose(option.value)} autoFocus={choice === option.value} className="sr-only" />
              <ChoiceIcon choice={option.value} />
              <span className="mt-2 text-[14px] font-bold text-[#1B2233]">{option.label}</span>
              <span className="text-[12px] text-[#565D70]">{option.hint}</span>
            </label>
          ))}
        </div>

        {!saved && (
          <p className="text-[13px] text-[#565D70]">
            {newOrder
              ? `Record ${newOrder.openedRecordNo} stays as it is. If you save, the sheet is saved as a new order:`
              : "This order isn't saved yet. Saving adds it as a new record."}
          </p>
        )}
        {!saved && newOrder && <NewOrderSummary order={newOrder} />}

        <AlertDialogFooter className="gap-2">
          <AlertDialogCancel className="h-9">Cancel</AlertDialogCancel>
          <Button type="button" variant={saved ? "default" : "outline"} className="h-9" onClick={onPrintOnly}>
            {saved ? "Print" : "Print only"}
          </Button>
          {!saved && (
            <Button type="button" className="h-9" onClick={onSaveAndPrint}>
              Print and Save
            </Button>
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
