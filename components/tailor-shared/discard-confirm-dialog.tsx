"use client"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"

// Which button was clicked, and whether the sheet had unsaved data at that moment.
export interface DiscardPrompt {
  action: "clear" | "exit" | "open"
  unsaved: boolean
}

const TEXT = {
  clear: {
    unsaved: {
      title: "Clear unsaved data?",
      body: "This sheet has data that isn't saved. If you clear it, that data will be lost.",
      confirm: "Clear anyway",
    },
    clean: {
      title: "Clear this sheet?",
      body: "There is nothing unsaved on this sheet. Clearing it only empties the form.",
      confirm: "Clear sheet",
    },
  },
  exit: {
    unsaved: {
      title: "Exit without saving?",
      body: "This sheet has data that isn't saved. If you exit, that data will be lost.",
      confirm: "Exit anyway",
    },
    clean: {
      title: "Exit this sheet?",
      body: "There is nothing unsaved on this sheet. You will go back to the categories page.",
      confirm: "Exit",
    },
  },
  open: {
    unsaved: {
      title: "Open this order without saving?",
      body: "This sheet has data that isn't saved. If you open the old order, that data will be lost.",
      confirm: "Open anyway",
    },
    clean: {
      title: "Open this order?",
      body: "There is nothing unsaved on this sheet. The old order will be shown on it.",
      confirm: "Open order",
    },
  },
}

interface DiscardConfirmDialogProps {
  // null = closed
  prompt: DiscardPrompt | null
  onCancel: () => void
  onConfirm: () => void
}

// Confirmation for the order sheets' Clear and Exit buttons and Last Order picks.
export function DiscardConfirmDialog({ prompt, onCancel, onConfirm }: DiscardConfirmDialogProps) {
  const unsaved = prompt?.unsaved ?? false
  const text = TEXT[prompt?.action ?? "clear"][unsaved ? "unsaved" : "clean"]
  return (
    <AlertDialog open={prompt !== null} onOpenChange={(open) => !open && onCancel()}>
      <AlertDialogContent className="w-full max-w-md gap-3 rounded-[10px] border border-[#DDD8CC] bg-white p-5 shadow-xl">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-[16px] font-bold text-[#1B2233]">
            {text.title}
          </AlertDialogTitle>
          <AlertDialogDescription className={unsaved ? "text-[13px] font-semibold text-[#A12B1D]" : "text-[13px] text-[#565D70]"}>
            {text.body}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="gap-2">
          <AlertDialogCancel className="h-9">Cancel</AlertDialogCancel>
          <AlertDialogAction className="h-9" onClick={onConfirm}>
            {text.confirm}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
