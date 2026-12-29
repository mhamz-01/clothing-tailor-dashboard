import { FIELD_CLASS } from "@/lib/constants/tailor-form"
import { cn } from "@/lib/utils"

// The two sides of every order sheet: client, measurements and options on the left;
// Record No., part designs and billing on the right, with equal gaps between them.
export const ORDER_COLUMNS_CLASS = "flex min-h-0 flex-1 gap-2"
export const ORDER_LEFT_CLASS = "flex min-h-0 min-w-0 flex-1 flex-col gap-2"
export const ORDER_RIGHT_CLASS = "flex min-h-0 w-[470px] shrink-0 flex-col justify-between gap-2"

// Shared by the client strip and the Record No. box beside it, so they line up.
export const STRIP_CARD_CLASS = "shrink-0 rounded-lg border border-[#857F70] bg-white px-2.5 py-2 shadow-[0_1px_3px_rgba(31,42,68,0.12)]"
export const STRIP_LABEL_CLASS = "text-[18px] font-bold whitespace-nowrap text-[#2A3550]"
export const STRIP_FIELD_CLASS = cn(FIELD_CLASS, "h-9 w-full text-[18px]")
// As tall as the field beside it; the thick navy border and tint set it apart
// from the grey-bordered inputs, so it reads as a button.
export const STRIP_BUTTON_CLASS =
  "flex h-9 w-10 shrink-0 cursor-pointer items-center justify-center rounded-[5px] border-2 border-[#1F2A44] bg-[#E8EDF7] text-[#1F2A44] hover:bg-[#1F2A44] hover:text-white focus-visible:ring-[3px] focus-visible:ring-[#1F2A44]/30 focus-visible:outline-none"

export function StripSearchButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} className={STRIP_BUTTON_CLASS}>
      <svg width="17" height="17" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5">
        <circle cx="5" cy="5" r="3.3" />
        <line x1="7.6" y1="7.6" x2="10.5" y2="10.5" />
      </svg>
    </button>
  )
}
