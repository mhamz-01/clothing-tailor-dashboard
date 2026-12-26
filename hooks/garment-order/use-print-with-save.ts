"use client"

import { useState } from "react"
import { errorMessage } from "@/lib/utils/error-message"
import { openPrintWindow, printHtml } from "@/lib/utils/print-window"
import type { StatusKind } from "@/types/shalwar-kameez"

export interface PrintWithSaveHost {
  // The order on screen is exactly what was last saved/opened from the database.
  // Save always files a new record, so asking again would only create duplicates.
  isAlreadySaved: () => boolean
  isSaving: boolean
  // Runs as the "save this too?" question opens.
  onAsk?: () => void
  // Why the order can't be saved yet, or null. Must be synchronous.
  getSaveError: () => string | null
  // Resolves to the new Record No., or null when the save failed (already reported).
  save: () => Promise<number | null>
  // Order sheet HTML; `recordNo` overrides the on-screen number after a save.
  buildHtml: (recordNo?: string) => string
  flash: (message: string, kind?: StatusKind) => void
}

// Print button flow shared by all five order sheets: unsaved orders first ask
// "save this too?", already-saved ones print straight away.
export function usePrintWithSave(host: PrintWithSaveHost) {
  const [open, setOpen] = useState(false)

  async function print() {
    try {
      // The window opens first: the click must still count as a user gesture.
      const printing = printHtml(host.buildHtml())
      host.flash("Preparing print…", "loading")
      await printing
      host.flash("Print window opened.", "success")
    } catch (error) {
      host.flash(`Not printed. ${errorMessage(error)}`, "error")
    }
  }

  function handlePrint() {
    if (host.isSaving) return host.flash("Still saving — try again in a moment.")
    if (host.isAlreadySaved()) return void print()
    host.onAsk?.()
    setOpen(true)
  }

  function printOnly() {
    setOpen(false)
    void print()
  }

  async function saveAndPrint() {
    setOpen(false)
    const problem = host.getSaveError()
    if (problem) return host.flash(problem, "error")

    // Opened before the save, while the click still counts as a user gesture -
    // browsers block pop-ups opened after waiting on the network.
    const printWindow = openPrintWindow()
    host.flash("Preparing print…", "loading")
    try {
      await printWindow.ready
    } catch (error) {
      printWindow.close()
      return host.flash(`${errorMessage(error)} Nothing was saved.`, "error")
    }

    let orderId: number | null
    try {
      orderId = await host.save()
    } catch (error) {
      printWindow.close()
      return host.flash(`Not saved. ${errorMessage(error)}`, "error")
    }
    if (orderId === null) return printWindow.close()

    try {
      await printWindow.print(host.buildHtml(String(orderId)))
      host.flash(`Order saved — Record ${orderId}. Print window opened.`, "success")
    } catch (error) {
      host.flash(`Saved, but not printed. ${errorMessage(error)}`, "error")
    }
  }

  return { open, handlePrint, printOnly, saveAndPrint, cancel: () => setOpen(false) }
}
