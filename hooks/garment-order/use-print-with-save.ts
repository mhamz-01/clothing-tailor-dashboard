"use client"

import { useState } from "react"
import { errorMessage } from "@/lib/utils/error-message"
import { printHtml } from "@/lib/utils/print-window"
import { buildReceiptHtml, buildSheetWithReceiptHtml, type ReceiptData } from "@/lib/utils/receipt"
import type { StatusKind } from "@/types/shalwar-kameez"

// How long "Order saved" stays on screen before the print window covers it.
const SAVED_MESSAGE_MS = 1200
// Browsers block a window opened too long after the click (5s in Chrome).
const CLICK_VALID_MS = 4500

export type PrintChoice = "sheet" | "receipt" | "both"

export interface PrintWithSaveHost {
  // The order on screen is exactly what was last saved/opened from the database.
  // Save always files a new record, so asking again would only create duplicates.
  isAlreadySaved: () => boolean
  isSaving: boolean
  // Runs as the dialog opens for an unsaved order.
  onAsk?: () => void
  // What is missing from the client details, or null. Checked before the dialog opens.
  getClientError: () => string | null
  // Why the order can't be saved yet, or null. Must be synchronous.
  getSaveError: () => string | null
  // Resolves to the new Record No., or null when the save failed (already reported).
  save: () => Promise<number | null>
  // Order sheet HTML and receipt contents; `recordNo` is given after a save, and
  // both must then show what was saved.
  buildSheet: (recordNo?: string) => string
  buildReceipt: (recordNo?: string) => ReceiptData
  flash: (message: string, kind?: StatusKind) => void
}

// Print button flow shared by all five order sheets: asks what to print and, when
// the order isn't saved yet, whether to save it too.
export function usePrintWithSave(host: PrintWithSaveHost) {
  const [open, setOpen] = useState(false)
  // Whether the order was already saved when the dialog opened.
  const [saved, setSaved] = useState(false)
  // Kept between prints, so the tailor's usual choice stays picked.
  const [choice, setChoice] = useState<PrintChoice>("sheet")

  function buildHtml(recordNo?: string) {
    if (choice === "sheet") return host.buildSheet(recordNo)
    const receipt = host.buildReceipt(recordNo)
    return choice === "receipt" ? buildReceiptHtml(receipt) : buildSheetWithReceiptHtml(host.buildSheet(recordNo), receipt)
  }

  async function print() {
    try {
      // The window opens first: the click must still count as a user gesture.
      const printing = printHtml(buildHtml())
      host.flash("Preparing print…", "loading")
      await printing
      host.flash("Print window opened.", "success")
    } catch (error) {
      host.flash(`Not printed. ${errorMessage(error)}`, "error")
    }
  }

  function handlePrint() {
    if (host.isSaving) return host.flash("Still saving — try again in a moment.")
    const problem = host.getClientError()
    if (problem) return host.flash(problem, "error")

    const alreadySaved = host.isAlreadySaved()
    if (!alreadySaved) host.onAsk?.()
    setSaved(alreadySaved)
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

    const clickedAt = Date.now()
    let orderId: number | null
    try {
      // Shows its own "saving" and "saved" messages, or why it failed.
      orderId = await host.save()
    } catch (error) {
      return host.flash(`Not saved. ${errorMessage(error)}`, "error")
    }
    if (orderId === null) return

    const savedMessage = `Order saved — Record ${orderId}.`
    const clickTimeLeft = CLICK_VALID_MS - (Date.now() - clickedAt)
    await new Promise((resolve) => setTimeout(resolve, Math.max(0, Math.min(SAVED_MESSAGE_MS, clickTimeLeft))))

    // The save took so long that the window would be blocked: ask for a new click.
    if (clickTimeLeft <= 0 || navigator.userActivation?.isActive === false) {
      host.flash(`${savedMessage} Press Print to print it.`, "success")
      setSaved(true)
      return setOpen(true)
    }

    try {
      await printHtml(buildHtml(String(orderId)))
      host.flash(`${savedMessage} Print window opened.`, "success")
    } catch (error) {
      host.flash(`Saved, but not printed. ${errorMessage(error)}`, "error")
    }
  }

  return { open, saved, choice, setChoice, handlePrint, printOnly, saveAndPrint, cancel: () => setOpen(false) }
}
