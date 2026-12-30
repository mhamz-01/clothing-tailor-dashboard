import type { ReactNode } from "react"

// The surface every panel of an order sheet sits on. Not overflow-hidden: the
// measurement history list drops out of its panel's heading.
export const PANEL_CLASS = "rounded-xl border border-tl-edge bg-tl-panel shadow-[0_3px_10px_rgba(11,75,76,0.14)]"

interface PanelHeadingProps {
  en: string
  ur: string
  // Controls beside the English title.
  children?: ReactNode
}

// Dark strip along the top of a panel, naming it in both languages.
export function PanelHeading({ en, ur, children }: PanelHeadingProps) {
  return (
    <div className="flex h-[30px] shrink-0 items-center justify-between rounded-t-[11px] bg-tl-head px-3 text-white">
      <div className="flex items-center gap-1.5">
        <h2 className="text-[16px] font-extrabold">{en}</h2>
        {children}
      </div>
      <span className="font-[family-name:var(--font-naskh)] text-[18px] leading-none font-bold" dir="rtl">
        {ur}
      </span>
    </div>
  )
}
