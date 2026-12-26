import { X } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { FIELD_CLASS } from "@/lib/constants/tailor-form"
import { isMeasurementChanged } from "@/lib/garments/measurement-history"
import { cn } from "@/lib/utils"
import { formatDueDate } from "@/lib/utils/date"
import type { PreviousMeasurements } from "@/types/order-history"

interface PreviousMeasurementsPanelProps {
  previous: PreviousMeasurements
  onClose: () => void
}

const CHANGED_CLASS = "border-[#C98A1B] bg-[#FBEFD5] font-bold"

// Read-only copy of the measurements panel holding the order picked from its
// history icon. It opens over the options panel, right beside the live measurements,
// so the old numbers stay in view while new ones are typed. Rows are the same
// height as the live ones and line up with them; a box turns amber once the
// live value differs. Must sit in a `relative` box that wraps the live panel.
export function PreviousMeasurementsPanel({ previous, onClose }: PreviousMeasurementsPanelProps) {
  const hasPairs = previous.rows.some((row) => row.ur && row.boxes.length > 1)

  return (
    <section
      aria-label="Previous measurements"
      className="absolute inset-y-0 left-full z-20 ml-1 flex w-full animate-in flex-col gap-1.5 rounded-lg border-2 border-[#1F2A44] bg-[#F7F4EC] p-2 shadow-[0_10px_28px_rgba(15,22,38,0.35)] duration-200 ease-out fade-in-0 slide-in-from-left-6 motion-reduce:animate-none"
    >
      <div className="flex items-center justify-between border-b border-[#D9D4C6] pb-[5px]">
        {/* Same line height as the live panel's heading, so the rows below line up. */}
        <span className="text-[12px] leading-[19.5px] font-bold whitespace-nowrap text-[#1F2A44]">
          {formatDueDate(previous.bookDate)}
          <span className="ml-2 text-[11px] font-semibold text-[#444C60]">Record {previous.recordNo}</span>
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close previous measurements"
          title="Close"
          className="-my-1 flex size-6 cursor-pointer items-center justify-center rounded text-[#444C60] hover:bg-[#E3DCCB] hover:text-[#1F2A44]"
        >
          <X className="size-4" />
        </button>
      </div>

      {previous.rows.map((row) => (
        <div
          key={row.key}
          className={cn(
            "grid items-center",
            !row.ur ? "mt-px grid-cols-2 gap-1.5" : hasPairs ? "grid-cols-[1fr_1fr_84px] gap-2" : "grid-cols-[1fr_104px] gap-2"
          )}
        >
          {row.boxes.map((box, index) => (
            <Input
              key={index}
              readOnly
              tabIndex={-1}
              value={box.previous}
              placeholder="—"
              aria-label={`Previous ${row.ur ?? "extra"}`}
              className={cn(FIELD_CLASS, "h-[23px]", isMeasurementChanged(box.previous, box.current) && CHANGED_CLASS)}
            />
          ))}
          {row.ur && (
            <span
              className="font-[family-name:var(--font-naskh)] text-right text-[20px] font-bold whitespace-nowrap text-[#1B2233]"
              dir="rtl"
            >
              {row.ur}
            </span>
          )}
        </div>
      ))}

      <Textarea
        readOnly
        tabIndex={-1}
        value={previous.note}
        placeholder="No note"
        aria-label="Previous note"
        className={cn(FIELD_CLASS, "min-h-11 flex-1 resize-none", previous.note.trim() !== previous.currentNote.trim() && CHANGED_CLASS)}
      />
    </section>
  )
}
