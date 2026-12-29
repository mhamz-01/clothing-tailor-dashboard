import type { RadioItem } from "@/types/shalwar-kameez"

interface ButtonTypePanelProps {
  options: RadioItem[]
  // Column this list occupies within the ancestor data-nav-container -- see
  // OrderSummaryPanel, which places this one column to the right of its
  // amount fields so ArrowRight/ArrowLeft can cross between them. Each
  // option is its own row (index), unlike the horizontal radio rows
  // elsewhere which fix the row and vary the column.
  navCol: number
  // Row/col of Order Summary's last amount field (Advance) -- this list can run
  // longer than that column, so any rows past its end have
  // no row-aligned amount field for ArrowLeft to land on. Those rows fall
  // back to landing here instead of doing nothing (see keyboard-nav's
  // data-nav-left-fallback); rows that do have an aligned field are
  // unaffected, since the exact row match wins first.
  leftFallbackRow: number
  leftFallbackCol: number
}

// Pick-any list of button types (silai): checkboxes, styled as small squares
// (appearance-none) to match the Claude Design spec pixel-for-pixel.
export function ButtonTypePanel({ options, navCol, leftFallbackRow, leftFallbackCol }: ButtonTypePanelProps) {
  return (
    <div className="flex w-[168px] shrink-0 flex-col gap-1 border-l border-[#D9D4C6] pl-2">
      <div className="mb-0.5 border-b border-[#D9D4C6] pb-1 text-[14px] leading-[18px] font-bold text-[#6F768A]">
        Silai / <span className="font-[family-name:var(--font-naskh)] text-[17px] font-bold">سلائی</span>
      </div>
      {options.map((option, index) => (
        <label
          key={option.value}
          className="-mx-1 flex cursor-pointer items-center gap-1.5 rounded-[4px] px-1 text-[12px] font-semibold text-[#0F1626] transition-colors hover:bg-[#EEF1F7] has-[:checked]:bg-[#D5DEF0] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[#1F2A44]"
        >
          <input
            type="checkbox"
            checked={option.checked}
            onChange={option.onChange}
            onKeyDown={(e) => {
              if (e.key !== "Enter") return
              e.preventDefault()
              option.onChange()
            }}
            data-nav-row={index}
            data-nav-col={navCol}
            data-nav-left-fallback={`${leftFallbackRow}:${leftFallbackCol}`}
            className="size-[14px] shrink-0 cursor-pointer appearance-none rounded-[2px] border border-[#6A6F7E] bg-white checked:border-[#1F2A44] checked:bg-[#1F2A44]"
          />
          {/* Urdu names; an older order's retired type is still in English. */}
          <span dir="auto" className="font-[family-name:var(--font-naskh),var(--font-inter)] text-[16px] leading-[22px] font-bold whitespace-nowrap">
            {option.label}
          </span>
        </label>
      ))}
    </div>
  )
}
