import type { ReactNode } from "react"
import { CHOICE_LABEL_CLASS, RadioMark } from "@/components/tailor-shared/choice-marks"
import type { RadioItem } from "@/types/shalwar-kameez"
import { cn } from "@/lib/utils"

interface RadioOptionGroupProps {
  title: string
  // Urdu title shown instead of `title` (Pant sheet labels its groups in Urdu).
  titleUr?: string
  name: string
  options: RadioItem[]
  // Rendered at the far right of the row (margin-left:auto) — the Size
  // quick-pick for Bain/Gala and Collar/Cut, or the Shalwar Zip checkbox for Daman.
  trailingSlot?: ReactNode
  // Row number this group occupies within the ancestor data-nav-container --
  // see StyleOptionsPanel, which stacks Pockets/Bain-Gala/Collar/Daman under
  // the checkbox block in one shared grid so Up/Down flows between all of
  // them instead of stopping at each row's own boundary.
  navRow: number
}

// Rows sit inside a shared option card (see OptionCard) separated by dividers,
// so a row carries no border, background or radius of its own.
const ROW_CLASS = "flex flex-auto items-stretch"

// The group's name on its own tint, so the names read as one column down the card.
const TITLE_CLASS = "flex w-[118px] shrink-0 items-center bg-tl-tint px-2.5 font-extrabold text-tl-bar"

// One bordered row per single-select option group (pocket, bain/gala, collar,
// daman) — each maps to a `*_type_id` FK in the schema. Mirrors the Claude
// Design spec (Shalwar Kameez Dashboard.dc.html) pixel-for-pixel.
//
// Options carry data-nav-row/col so arrow keys can reach them from the panel-
// level handler (see lib/utils/keyboard-nav) -- same as the checkbox group,
// arrow navigation only moves the hover/focus spot, it never selects an
// option by itself. Enter selects the focused one, same convention as
// Enter-to-toggle on checkboxes.
export function RadioOptionGroup({ title, titleUr, name, options, trailingSlot, navRow }: RadioOptionGroupProps) {
  return (
    <div className={ROW_CLASS}>
      {titleUr ? (
        <span className={cn(TITLE_CLASS, "font-[family-name:var(--font-naskh)] text-[20px]")} dir="rtl">{titleUr}</span>
      ) : (
        <span className={cn(TITLE_CLASS, "text-[17px] leading-tight")}>{title}</span>
      )}
      <div className="flex min-w-0 flex-1 items-center gap-2 py-2 pr-3 pl-1.5">
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1">
        {options.map((option, index) => (
          <label key={option.value} className={CHOICE_LABEL_CLASS}>
            <input
              type="radio"
              name={name}
              checked={option.checked}
              onChange={option.onChange}
              onKeyDown={(e) => {
                if (e.key !== "Enter") return
                e.preventDefault()
                option.onChange()
              }}
              data-nav-row={navRow}
              data-nav-col={index}
              className="peer sr-only"
            />
            <RadioMark />
            {option.label}
          </label>
        ))}
      </div>
      {trailingSlot}
      </div>
    </div>
  )
}
