import { Fragment, useState } from "react"
import { PANEL_CLASS, PanelHeading } from "@/components/tailor-shared/panel"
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
    <div className={cn(PANEL_CLASS, "shrink-0")}>
      <PanelHeading en="Part designs" ur="حصے" />
      <div
        className="grid grid-cols-[1fr_1fr_1fr_72px] items-center gap-x-1.5 gap-y-[5px] p-[9px] pt-1.5"
        data-nav-container
        onKeyDown={handleGridArrowKeyDown}
      >
        <div className="text-center text-[15px] font-extrabold text-tl-bar">Design #</div>
        <div className="text-center text-[15px] font-extrabold text-tl-bar">Size 1</div>
        <div className="text-center text-[15px] font-extrabold text-tl-bar">Size 2</div>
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
              className="flex h-[30px] items-center justify-center cursor-pointer rounded-[5px] bg-tl-main font-[family-name:var(--font-naskh)] text-[18px] font-bold whitespace-nowrap text-white outline-none hover:bg-tl-main-hover focus-visible:ring-[3px] focus-visible:ring-tl-accent"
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
