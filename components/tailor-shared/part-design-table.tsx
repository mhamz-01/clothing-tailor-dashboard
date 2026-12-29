import { Fragment, useState } from "react"
import { PartDesignPickerModal } from "@/components/tailor-shared/part-design-picker-modal"
import { Input } from "@/components/ui/input"
import { designFromTyped, designLabel } from "@/lib/constants/shalwar-kameez"
import { FIELD_CLASS } from "@/lib/constants/tailor-form"
import { cn } from "@/lib/utils"
import { formatSizeLabel } from "@/lib/utils/format-size"
import { handleGridArrowKeyDown } from "@/lib/utils/keyboard-nav"
import type { CheckboxItem, PartDesignRowState } from "@/types/shalwar-kameez"

interface PartDesignTableProps {
  rows: PartDesignRowState[]
  onSizeChange: (index: number, field: "size1" | "size2" | "designNo", value: string) => void
  fiveButtonsItem: CheckboxItem
}

// One row per garment part (bazu / kuf / button patti / jaib) — feeds
// `order_part_designs` (part_type + size1/size2 + design_no) once wired up.
// Mirrors the Claude Design spec (Shalwar Kameez Dashboard.dc.html)
// pixel-for-pixel: flexible 1fr columns (not fixed px) and a plain text
// input for Design # instead of a dropdown. Clicking the Urdu label button
// opens PartDesignPickerModal, which writes back into the same three fields
// as the row's manual inputs below.
//
// Arrow keys move through the grid (Design #/Size 1/Size 2/design button ×
// one row per part) instead of doing nothing -- see lib/utils/keyboard-nav.
// Left/Right on the text fields still moves the caret normally mid-value,
// only jumping cells once it's at that edge.
export function PartDesignTable({ rows, onSizeChange, fiveButtonsItem }: PartDesignTableProps) {
  const [modalIndex, setModalIndex] = useState<number | null>(null)
  const modalRow = modalIndex !== null ? rows[modalIndex] : null

  return (
    <div className="shrink-0 rounded-lg border border-[#857F70] bg-white p-[9px] shadow-[0_1px_3px_rgba(31,42,68,0.12)]">
      <div
        className="grid grid-cols-[1fr_1fr_1fr_72px] items-center gap-x-1.5 gap-y-[5px]"
        data-nav-container
        onKeyDown={handleGridArrowKeyDown}
      >
        <div className="text-center text-[13px] font-bold tracking-[0.05em] text-[#444C60] uppercase">Design #</div>
        <div className="text-center text-[13px] font-bold tracking-[0.05em] text-[#444C60] uppercase">Size 1</div>
        <div className="text-center text-[13px] font-bold tracking-[0.05em] text-[#444C60] uppercase">Size 2</div>
        <div />

        {rows.map((row, index) => (
          <Fragment key={row.key}>
            <Input
              value={designLabel(row.key, row.designNo)}
              onChange={(e) => onSizeChange(index, "designNo", designFromTyped(row.key, e.target.value, row.designNo))}
              placeholder="—"
              className={cn(FIELD_CLASS, "h-[30px] text-center")}
              data-nav-row={index}
              data-nav-col={0}
            />
            <Input
              type="text"
              value={formatSizeLabel(row.size1)}
              onChange={(e) => onSizeChange(index, "size1", e.target.value)}
              placeholder="—"
              className={cn(FIELD_CLASS, "h-[30px] text-center")}
              data-nav-row={index}
              data-nav-col={1}
            />
            <Input
              type="text"
              value={formatSizeLabel(row.size2)}
              onChange={(e) => onSizeChange(index, "size2", e.target.value)}
              placeholder="—"
              className={cn(FIELD_CLASS, "h-[30px] text-center")}
              data-nav-row={index}
              data-nav-col={2}
            />
            <button
              type="button"
              onClick={() => setModalIndex(index)}
              dir="rtl"
              className="flex h-[30px] items-center justify-center rounded-[3px] border border-[#1F2A44] bg-white font-[family-name:var(--font-naskh)] text-[18px] font-bold whitespace-nowrap text-[#1B2233]"
              data-nav-row={index}
              data-nav-col={3}
            >
              {row.ur}
            </button>
          </Fragment>
        ))}
      </div>

      <PartDesignPickerModal
        open={modalIndex !== null}
        row={modalRow}
        onOpenChange={(open) => {
          if (!open) setModalIndex(null)
        }}
        onChange={(field, value) => {
          if (modalIndex === null) return
          onSizeChange(modalIndex, field, value)
        }}
        fiveButtonsItem={fiveButtonsItem}
      />
    </div>
  )
}
