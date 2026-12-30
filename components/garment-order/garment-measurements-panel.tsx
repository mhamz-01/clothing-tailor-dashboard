import { PANEL_CLASS, PanelHeading } from "@/components/tailor-shared/panel"
import { MeasurementHistoryButton } from "@/components/tailor-shared/measurement-history-button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { FIELD_CLASS, NO_SPINNER_CLASS } from "@/lib/constants/tailor-form"
import { cn } from "@/lib/utils"
import { handleGridArrowKeyDown } from "@/lib/utils/keyboard-nav"
import type { GarmentMeasurement } from "@/types/garment-form"
import type { MeasurementHistory } from "@/types/order-history"

interface GarmentMeasurementsPanelProps {
  measurements: GarmentMeasurement[]
  values: Record<string, string>
  onChange: (column: string, value: string) => void
  note: string
  onNoteChange: (value: string) => void
  history: MeasurementHistory
}

const inputClass = cn(FIELD_CLASS, NO_SPINNER_CLASS, "h-7")

// Left column: one row per measurement of the garment (one value box, or two on
// the Shirt sheet) with its Urdu name, then the Note box. Rows come straight
// from the garment definition. Arrow keys step between boxes (keyboard-nav),
// same convention as the Shalwar Kameez measurements panel.
export function GarmentMeasurementsPanel({ measurements, values, onChange, note, onNoteChange, history }: GarmentMeasurementsPanelProps) {
  const hasPairs = measurements.some((m) => m.secondColumn)

  return (
    <div
      className={cn(PANEL_CLASS, "flex min-h-0 flex-col")}
      data-nav-container
      onKeyDown={handleGridArrowKeyDown}
    >
      <PanelHeading en="Measurements" ur="پیمائش">
        <MeasurementHistoryButton history={history} />
      </PanelHeading>

      <div className="flex min-h-0 flex-1 flex-col gap-1.5 p-[9px]">
      {measurements.map((measurement, index) => (
        <div key={measurement.column} className={cn("grid items-center gap-2", hasPairs ? "grid-cols-[1fr_1fr_84px]" : "grid-cols-[1fr_104px]")}>
          <Input
            type="number"
            value={values[measurement.column] ?? ""}
            onChange={(e) => onChange(measurement.column, e.target.value)}
            placeholder="—"
            className={inputClass}
            data-nav-row={index}
            data-nav-col={0}
          />
          {measurement.secondColumn && (
            <Input
              type="number"
              value={values[measurement.secondColumn] ?? ""}
              onChange={(e) => onChange(measurement.secondColumn!, e.target.value)}
              placeholder="—"
              className={inputClass}
              data-nav-row={index}
              data-nav-col={1}
            />
          )}
          <label
            className="font-[family-name:var(--font-naskh)] text-right text-[22px] leading-[28px] font-bold whitespace-nowrap text-tl-bar"
            dir="rtl"
          >
            {measurement.ur}
          </label>
        </div>
      ))}

      <Textarea
        value={note}
        onChange={(e) => onNoteChange(e.target.value)}
        placeholder="Note…"
        className={cn(FIELD_CLASS, "min-h-11 flex-1 resize-none")}
        data-nav-row={measurements.length}
        data-nav-col={0}
      />
      </div>
    </div>
  )
}
