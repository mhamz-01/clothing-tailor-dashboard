import { STRIP_CARD_CLASS, STRIP_FIELD_CLASS, STRIP_LABEL_CLASS, StripSearchButton } from "@/components/tailor-shared/strip-controls"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"

interface RecordNoBoxProps {
  recordNo: string
  onSearch: () => void
  // When given, the box becomes editable and Enter/search runs onSearch
  // (Waistcoat/Pant/Coat/Shirt). Omitted on Shalwar Kameez, where it stays a
  // read-only system counter.
  onChange?: (value: string) => void
}

// Top of the right column, beside the client strip.
export function RecordNoBox({ recordNo, onSearch, onChange }: RecordNoBoxProps) {
  return (
    <div className={cn(STRIP_CARD_CLASS, "flex items-center gap-2.5")}>
      <Label className={STRIP_LABEL_CLASS}>Record No.</Label>
      <div className="flex min-w-0 flex-1 gap-1">
        <Input
          value={recordNo}
          readOnly={!onChange}
          onChange={onChange ? (e) => onChange(e.target.value) : undefined}
          onKeyDown={onChange ? (e) => e.key === "Enter" && onSearch() : undefined}
          title={onChange ? "Type a Record No. and press Enter to open that order" : "System-tracked — increments automatically on save"}
          className={cn(STRIP_FIELD_CLASS, "tabular-nums", !onChange && "bg-[#F1EEE6] text-[#444C60]")}
        />
        <StripSearchButton label="Search record" onClick={onSearch} />
      </div>
    </div>
  )
}
