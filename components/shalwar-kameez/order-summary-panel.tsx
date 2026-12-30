import { ButtonTypePanel } from "@/components/tailor-shared/button-type-panel"
import { PANEL_CLASS, PanelHeading } from "@/components/tailor-shared/panel"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { FIELD_CLASS, NO_SPINNER_CLASS } from "@/lib/constants/shalwar-kameez"
import { cn } from "@/lib/utils"
import { handleGridArrowKeyDown } from "@/lib/utils/keyboard-nav"
import type { OrderAmounts, RadioItem } from "@/types/shalwar-kameez"

// Amount fields (including Delivery Date) sit in nav column 0, Button Type
// in column 1 (see ButtonTypePanel) -- so ArrowRight from any amount field
// reaches the button type in the same row, and ArrowLeft from a button type
// goes back. Delivery Date's native Up/Down/Left/Right (step/move between
// its day/month/year segments) is suppressed at the keyboard-nav level so it
// behaves like any other cell here; Enter opens its date picker instead of
// stepping a segment (see the Input below).
const AMOUNT_NAV_COL = 0
const BUTTON_TYPE_NAV_COL = 1
// Advance's row -- the last amount field, and the fallback landing spot for
// ArrowLeft from a Button Type row with no row-aligned amount field of its
// own (see ButtonTypePanel's leftFallbackRow/leftFallbackCol).
const AMOUNT_LAST_ROW = 6

interface OrderSummaryPanelProps {
  order: OrderAmounts
  onOrderFieldChange: (key: keyof OrderAmounts, value: string) => void
  // Computed from order_pricing_settings/button_types.price * Suit Qty (see
  // use-shalwar-kameez-form.ts) rather than a tailor-entered order field --
  // read-only here, hence not part of `order`/`onOrderFieldChange`.
  tailoringAmount: number
  // Settings-page defaults, shown as placeholders -- they apply whenever the
  // matching box is left blank (see amountOrDefault in the form hook).
  defaultAmounts: { clothAmount: number; shillingAmt: number; othersAmt: number }
  total: number
  balance: number
  buttonOptions: RadioItem[]
}

function placeholderFor(defaultAmount: number): string | undefined {
  return defaultAmount ? String(defaultAmount) : undefined
}

const labelClass = "text-[16px] font-extrabold text-tl-bar"
const fieldClass = cn(FIELD_CLASS, "h-[26px] text-right tabular-nums")

// Bottom half of the right column: amounts on the left, Button Type list on
// the right, in one bordered box. Mirrors the Claude Design spec (Shalwar
// Kameez Dashboard.dc.html) pixel-for-pixel, including its field labels
// ("Suit Qty", "Cloth Amount", "Shiling Amt").
export function OrderSummaryPanel({ order, onOrderFieldChange, tailoringAmount, defaultAmounts, total, balance, buttonOptions }: OrderSummaryPanelProps) {
  return (
    <div
      className={cn(PANEL_CLASS, "shrink-0")}
      data-nav-container
      onKeyDown={handleGridArrowKeyDown}
    >
      <PanelHeading en="Bill" ur="بل" />
      <div className="flex gap-2 p-[9px]">
      <div className="flex flex-1 flex-col gap-1.5">
        <div className="grid grid-cols-[auto_1fr] items-center gap-x-2 gap-y-1.5">
          <Label className={labelClass}>Suit Qty</Label>
          <Input
            type="number"
            value={order.quantity}
            onChange={(e) => onOrderFieldChange("quantity", e.target.value)}
            className={cn(fieldClass, NO_SPINNER_CLASS)}
            data-nav-row={0}
            data-nav-col={AMOUNT_NAV_COL}
          />

          <Label className={labelClass}>Delivery Date</Label>
          <Input
            type="date"
            value={order.deliveryDate}
            onChange={(e) => onOrderFieldChange("deliveryDate", e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== "Enter") return
              e.preventDefault()
              e.currentTarget.showPicker?.()
            }}
            className={fieldClass}
            data-nav-row={1}
            data-nav-col={AMOUNT_NAV_COL}
          />

          <Label className={labelClass}>Tailoring Amt</Label>
          <Input
            type="number"
            value={tailoringAmount}
            readOnly
            title="Set from Settings — base amount × Suit Qty"
            className={cn(fieldClass, NO_SPINNER_CLASS, "bg-tl-tint text-tl-soft")}
            data-nav-row={2}
            data-nav-col={AMOUNT_NAV_COL}
          />

          <Label className={labelClass}>Cloth Amount</Label>
          <Input
            type="number"
            value={order.clothAmount}
            placeholder={placeholderFor(defaultAmounts.clothAmount)}
            onChange={(e) => onOrderFieldChange("clothAmount", e.target.value)}
            className={cn(fieldClass, NO_SPINNER_CLASS)}
            data-nav-row={3}
            data-nav-col={AMOUNT_NAV_COL}
          />

          <Label className={labelClass}>Shiling Amt</Label>
          <Input
            type="number"
            value={order.shillingAmt}
            placeholder={placeholderFor(defaultAmounts.shillingAmt)}
            onChange={(e) => onOrderFieldChange("shillingAmt", e.target.value)}
            className={cn(fieldClass, NO_SPINNER_CLASS)}
            data-nav-row={4}
            data-nav-col={AMOUNT_NAV_COL}
          />

          <Label className={labelClass}>Others Amt</Label>
          <Input
            type="number"
            value={order.othersAmt}
            placeholder={placeholderFor(defaultAmounts.othersAmt)}
            onChange={(e) => onOrderFieldChange("othersAmt", e.target.value)}
            className={cn(fieldClass, NO_SPINNER_CLASS)}
            data-nav-row={5}
            data-nav-col={AMOUNT_NAV_COL}
          />
        </div>

        <div className="mt-0.5 grid grid-cols-[auto_1fr] items-center gap-x-2 gap-y-1.5 border-t border-tl-rule pt-1.5">
          <Label className="text-[16px] font-extrabold text-tl-bar">Total</Label>
          <div className="flex h-7 items-center justify-end rounded-[5px] border border-tl-edge bg-tl-tint px-1.5 text-[16px] font-extrabold tabular-nums text-tl-bar">
            Rs {total.toFixed(2)}
          </div>

          <Label className={labelClass}>Advance</Label>
          <Input
            type="number"
            value={order.advance}
            onChange={(e) => onOrderFieldChange("advance", e.target.value)}
            className={fieldClass}
            data-nav-row={AMOUNT_LAST_ROW}
            data-nav-col={AMOUNT_NAV_COL}
          />

          <Label className="text-[16px] font-extrabold text-tl-bar">Balance</Label>
          <div className="flex h-7 items-center justify-end rounded-[5px] border border-tl-main bg-tl-main px-1.5 text-[16px] font-extrabold tabular-nums text-white">
            Rs {balance.toFixed(2)}
          </div>
        </div>
      </div>

      <ButtonTypePanel
        options={buttonOptions}
        navCol={BUTTON_TYPE_NAV_COL}
        leftFallbackRow={AMOUNT_LAST_ROW}
        leftFallbackCol={AMOUNT_NAV_COL}
      />
      </div>
    </div>
  )
}
