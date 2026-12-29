"use client"

import { useEffect, useState } from "react"
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { RECEIPT_HEIGHT_MM, RECEIPT_WIDTH_MM } from "@/lib/utils/receipt"

interface ReceiptPreviewDialogProps {
  open: boolean
  html: string
  onCancel: () => void
  onConfirm: () => void
}

const PX_PER_MM = 96 / 25.4
const PAGE_WIDTH = RECEIPT_WIDTH_MM * PX_PER_MM
const PAGE_HEIGHT = RECEIPT_HEIGHT_MM * PX_PER_MM

// Room taken by the dialog around the page: header, buttons, padding and the
// window's own edge margin.
const DIALOG_CHROME_HEIGHT = 250
const DIALOG_CHROME_WIDTH = 110
// Widest the page can be inside the dialog's max-w-lg.
const MAX_PREVIEW_WIDTH = 440

// Shown when "Print Receipt" is clicked, before anything actually prints --
// the iframe renders the *exact* HTML string that printReceiptHtml (see
// lib/utils/receipt) will hand to the printer, so what the tailor
// approves here is pixel-identical to what comes out on paper, not just a
// similar-looking mockup. Confirming closes this dialog and opens the
// browser's print dialog for the receipt; cancelling discards it with
// nothing printed.
//
// The iframe is laid out at real A5 size and only shrunk visually (CSS
// transform) until the whole page fits the window, so there is no scrolling; a
// wrapper of the scaled size keeps the dialog as small as what is visible.
export function ReceiptPreviewDialog({ open, html, onCancel, onConfirm }: ReceiptPreviewDialogProps) {
  const [scale, setScale] = useState(0.5)

  useEffect(() => {
    if (!open) return
    function fit() {
      const width = Math.min(window.innerWidth - DIALOG_CHROME_WIDTH, MAX_PREVIEW_WIDTH)
      const height = window.innerHeight - DIALOG_CHROME_HEIGHT
      setScale(Math.max(0.2, Math.min(1, width / PAGE_WIDTH, height / PAGE_HEIGHT)))
    }
    fit()
    window.addEventListener("resize", fit)
    return () => window.removeEventListener("resize", fit)
  }, [open])

  return (
    <AlertDialog open={open} onOpenChange={(next) => !next && onCancel()}>
      <AlertDialogContent className="w-full max-w-lg gap-3 rounded-[10px] border border-[#DDD8CC] bg-white p-5 shadow-xl">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-[14px] font-bold text-[#1B2233]">Print receipt?</AlertDialogTitle>
          <AlertDialogDescription className="text-[12px] text-[#565D70]">
            This is exactly what will print. Confirm to send it to the printer.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="flex justify-center rounded-[6px] border border-[#DDD8CC] bg-[#F1EEE6] p-3">
          <div style={{ width: PAGE_WIDTH * scale, height: PAGE_HEIGHT * scale }}>
            <iframe
              title="Receipt preview"
              srcDoc={html}
              style={{
                width: PAGE_WIDTH,
                height: PAGE_HEIGHT,
                border: 0,
                background: "white",
                transform: `scale(${scale})`,
                transformOrigin: "top left",
              }}
            />
          </div>
        </div>

        <AlertDialogFooter className="gap-2">
          <Button type="button" variant="outline" className="h-9" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="button" className="h-9" onClick={onConfirm}>
            Confirm &amp; Print
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
