import { PANEL_CLASS } from "@/components/tailor-shared/panel"
import { FIELD_CLASS } from "@/lib/constants/tailor-form"
import { cn } from "@/lib/utils"

// The two sides of every order sheet: client, measurements and options on the left;
// Record No., part designs and billing on the right, with equal gaps between them.
export const ORDER_COLUMNS_CLASS = "flex min-h-0 flex-1 gap-2"
export const ORDER_LEFT_CLASS = "flex min-h-0 min-w-0 flex-1 flex-col gap-2"
export const ORDER_RIGHT_CLASS = "flex min-h-0 w-[470px] shrink-0 flex-col justify-between gap-2"

// Shared by the client strip and the Record No. box beside it, so they line up.
export const STRIP_CARD_CLASS = cn(PANEL_CLASS, "shrink-0 px-3 py-2")
export const STRIP_LABEL_CLASS = "text-[18px] font-extrabold whitespace-nowrap text-tl-bar"
export const STRIP_FIELD_CLASS = cn(FIELD_CLASS, "h-9 w-full text-[18px]")
// As tall as the field beside it; solid teal sets it apart from the pale inputs, so
// it reads as a button.
export const STRIP_BUTTON_CLASS =
  "flex h-9 w-10 shrink-0 cursor-pointer items-center justify-center rounded-[6px] bg-tl-main text-white hover:bg-tl-main-hover focus-visible:ring-[3px] focus-visible:ring-tl-accent focus-visible:outline-none"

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
