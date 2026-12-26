"use client"

import { Check, X } from "lucide-react"
import Image from "next/image"
import type { CSSProperties } from "react"
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { PART_DESIGN_SIZE_CONFIG, designLabel, pickableDesigns } from "@/lib/constants/shalwar-kameez"
import { cn } from "@/lib/utils"
import { formatSizeLabel } from "@/lib/utils/format-size"
import type { CheckboxItem, PartDesignKey, PartDesignRowState } from "@/types/shalwar-kameez"

const DEFAULT_IMAGE_COLUMNS = 4
const DEFAULT_IMAGE_ROW_HEIGHT = 130
// Kuf/Bazu/Button Patti each have too few source images to fill a 4-column
// row more than twice over -- at the default column count they'd leave the
// image area looking sparse/empty next to the much taller size lists beside
// it, and each thumbnail would render small. Fewer columns means fewer,
// bigger images per row and more rows overall, closing that gap.
const IMAGE_COLUMNS_BY_PART: Partial<Record<PartDesignKey, number>> = {
  kuf: 2,
  bazu: 2,
  buttonPatti: 3,
}

// Paired with the narrower column counts above -- a taller row keeps each
// bigger, wider thumbnail from looking squashed, and helps the image grid's
// total height track the size lists' fixed h-64 instead of falling well
// short of it.
const IMAGE_ROW_HEIGHT_BY_PART: Partial<Record<PartDesignKey, number>> = {
  bazu: 170,
  buttonPatti: 170,
}

// The modal always fits the screen without scrolling: size rows and image rows
// keep their normal height when there is room, and shrink together when there
// isn't. These are the pixels around them that don't shrink.
const MODAL_MAX_HEIGHT = "97dvh"
const MODAL_CHROME_PX = 84 // padding, border, title and the gap under it
const FOOTER_PX = 32 // "5 Buttons" row, Button Patti only
const SIZE_LISTS_CHROME_PX = 60 // both lists' headers and borders, and the gap between
const SIZE_ROW_PX = 21
const IMAGE_GAP_PX = 10

function fitRowHeight(maxPx: number, rows: number, fixedPx: number): string {
  return `min(${maxPx}px, calc((${MODAL_MAX_HEIGHT} - ${fixedPx}px) / ${rows}))`
}

interface PartDesignPickerModalProps {
  open: boolean
  row: PartDesignRowState | null
  onOpenChange: (open: boolean) => void
  onChange: (field: "designNo" | "size1" | "size2", value: string) => void
  fiveButtonsItem: CheckboxItem
}

// Opened from the Urdu label button on each part-design row (bazu / kuf /
// button patti / jaib). Images are laid out left-to-right, wrapping at
// IMAGE_COLUMNS per row, in a flex row alongside the two size scroll-lists --
// each list keeps its own height (see SizeOptionList) rather than stretched to
// match the image grid, so a short image grid (e.g. bazu/kuf's 2 rows) won't
// squeeze the size lists down below a usable row count.
//
// Every pick is written straight through `onChange` into the form's own
// state -- there is no local draft and no Save/Cancel step, so closing the
// dialog by any route (the X, Esc, the backdrop) keeps whatever was picked.
// Clicking a picked design/size again deselects it; Clear empties everything
// this modal shows, including 5 Buttons on Button Patti.
export function PartDesignPickerModal({ open, row, onOpenChange, onChange, fiveButtonsItem }: PartDesignPickerModalProps) {
  if (!row) return null

  const { designNo, size1, size2 } = row

  const images = pickableDesigns(row.key)
  const imageColumns = IMAGE_COLUMNS_BY_PART[row.key] ?? DEFAULT_IMAGE_COLUMNS
  const imageRowHeight = IMAGE_ROW_HEIGHT_BY_PART[row.key] ?? DEFAULT_IMAGE_ROW_HEIGHT
  const sizeConfig = PART_DESIGN_SIZE_CONFIG[row.key]
  const hasFiveButtons = row.key === "buttonPatti"
  const fixedPx = MODAL_CHROME_PX + (hasFiveButtons ? FOOTER_PX : 0)
  const imageRows = Math.ceil(images.length / imageColumns)
  const fittedImageHeight = fitRowHeight(imageRowHeight, imageRows, fixedPx + (imageRows - 1) * IMAGE_GAP_PX)
  const sizeRows = sizeConfig.size1Options.length + sizeConfig.size2Options.length
  const sizeRowHeight = fitRowHeight(SIZE_ROW_PX, sizeRows, fixedPx + SIZE_LISTS_CHROME_PX)
  const canClear = Boolean(designNo || size1 || size2 || (hasFiveButtons && fiveButtonsItem.checked))

  function handleClear() {
    onChange("designNo", "")
    onChange("size1", "")
    onChange("size2", "")
    if (hasFiveButtons && fiveButtonsItem.checked) fiveButtonsItem.onChange()
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent
        style={{ maxHeight: MODAL_MAX_HEIGHT }}
        className="relative w-full max-w-[820px] gap-3 overflow-y-auto rounded-[10px] border border-[#DDD8CC] bg-white p-5 shadow-xl"
      >
        <button
          type="button"
          aria-label="Close"
          onClick={() => onOpenChange(false)}
          className="absolute top-3 right-3 flex size-8 items-center justify-center rounded-[5px] text-[#1B2233] hover:bg-[#F1EEE6]"
        >
          <X className="size-5" />
        </button>
        <button
          type="button"
          onClick={handleClear}
          disabled={!canClear}
          className="absolute top-3 right-13 h-8 rounded-[5px] border border-[#A12B1D] bg-[#FBECEA] px-3 text-[13px] font-bold text-[#A12B1D] hover:bg-[#F5D9D5] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-[#FBECEA]"
        >
          Clear
        </button>
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2 text-[14px] font-bold text-[#1B2233]">
            <span className="font-[family-name:var(--font-naskh)] text-[20px]" dir="rtl">
              {row.ur}
            </span>
            {row.label} Design
          </AlertDialogTitle>
        </AlertDialogHeader>

        <div className="flex items-start gap-3">
          <div className="grid flex-1 gap-2.5" style={{ gridTemplateColumns: `repeat(${imageColumns}, 1fr)`, gridAutoRows: fittedImageHeight }}>
            {images.map((image, i) => {
              const selected = designNo === image.value
              return (
                <button
                  key={image.value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onChange("designNo", selected ? "" : image.value)}
                  style={{ gridColumn: (i % imageColumns) + 1, gridRow: Math.floor(i / imageColumns) + 1 }}
                  className={cn(
                    "relative overflow-hidden rounded-[6px] border-2 bg-[#FBFAF6] p-1.5",
                    selected ? "border-[#1F2A44]" : "border-[#DDD8CC] hover:border-[#CFC9BA]"
                  )}
                >
                  {/* object-contain (not cover) — these are line-art references, cropping would cut off part of the design */}
                  <Image src={image.src} alt={`${row.label} ${designLabel(row.key, image.value)}`} fill sizes="220px" className="object-contain" />
                  <span
                    className={cn(
                      "absolute top-1.5 left-1.5 flex size-5 items-center justify-center rounded-sm border",
                      selected ? "border-[#1F2A44] bg-[#1F2A44]" : "border-[#CFC9BA] bg-white"
                    )}
                  >
                    {selected && <Check className="size-3.5 text-white" strokeWidth={3} />}
                  </span>
                  <span className="absolute right-1.5 bottom-1.5 rounded-[3px] bg-[#1F2A44]/70 px-1.5 py-0.5 text-[11px] font-bold text-white">
                    {designLabel(row.key, image.value)}
                  </span>
                </button>
              )
            })}
          </div>

          <div className="flex w-[170px] shrink-0 flex-col gap-2" style={{ "--size-row": sizeRowHeight } as CSSProperties}>
            <SizeOptionList label={sizeConfig.size1Label} options={sizeConfig.size1Options} value={size1} onChange={(v) => onChange("size1", v)} />
            <SizeOptionList label={sizeConfig.size2Label} options={sizeConfig.size2Options} value={size2} onChange={(v) => onChange("size2", v)} />
          </div>
        </div>

        {hasFiveButtons && (
          <AlertDialogFooter className="items-center gap-2">
            <label className="mr-auto flex cursor-pointer items-center gap-1.5 text-[13px] font-semibold text-[#1B2233]">
              <input
                type="checkbox"
                checked={fiveButtonsItem.checked}
                onChange={fiveButtonsItem.onChange}
                className="size-4 cursor-pointer accent-[#1B2233]"
              />
              {fiveButtonsItem.label}
            </label>
          </AlertDialogFooter>
        )}
      </AlertDialogContent>
    </AlertDialog>
  )
}

interface SizeOptionListProps {
  label: string
  options: string[]
  value: string
  onChange: (value: string) => void
}

// Deliberately not a <select>/dropdown — a bordered list of always-visible
// option buttons, per spec. Rows are tight and stacked with hairline dividers
// (not spaced-out pills), and the two lists stack in a single column. Each
// list shows every option with no inner scroll; --size-row (set by the modal)
// is the row height that makes both lists fit the screen.
function SizeOptionList({ label, options, value, onChange }: SizeOptionListProps) {
  return (
    <div className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-[5px] border border-[#DDD8CC] bg-white">
      <div className="shrink-0 border-b border-[#DDD8CC] bg-[#FBFAF6] px-1 py-1 text-center text-[10px] font-bold tracking-[0.05em] text-[#565D70] uppercase">
        {label}
      </div>
      <div className="flex flex-col divide-y divide-[#E9E4D8]">
        {options.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={value === option}
            onClick={() => onChange(value === option ? "" : option)}
            className={cn(
              "flex h-(--size-row) w-full shrink-0 items-center justify-center px-1 text-[length:min(14px,calc(var(--size-row)*0.85))] leading-none font-semibold whitespace-nowrap",
              value === option ? "bg-[#1F2A44] text-white" : "text-[#1B2233] hover:bg-[#F1EEE6]"
            )}
          >
            {formatSizeLabel(option)}
          </button>
        ))}
      </div>
    </div>
  )
}
