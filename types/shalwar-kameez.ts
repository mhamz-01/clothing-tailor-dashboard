import type { LatestClientOrder } from "@/types/garment-order"
import type { OpenedOrder } from "@/types/order-history"

// Keys below intentionally mirror the column/enum names in tailor-schema-supabase.md
// (measurements -> shalwar_kameez_details, radios -> *_type_code enums, styleFlags ->
// style_flag_code) so wiring this form up to Supabase later is a straight mapping.

export type MeasurementKey =
  | "lambai"
  | "chaati"
  | "bazu"
  | "teera"
  | "collarM"
  | "kamar"
  | "daman"
  | "shalwarLambai"
  | "pancha"

export interface MeasurementDefinition {
  key: MeasurementKey
  ur: string
}

export type BasicCheckKey = "isLargeButtons" | "shalwarZip"

export type StyleFlagKey = "kafDboty" | "btnDboty" | "noLbl" | "kajPatti" | "fiveBtn" | "fancyButton" | "shoulderDown" | "threeSpinBookram" | "kufDoubleBookram"

export interface CheckDefinition<K extends string> {
  key: K
  label: string
}

export type PartDesignKey = "bazu" | "kuf" | "buttonPatti" | "jaib"

export interface PartDesignDefinition {
  key: PartDesignKey
  label: string
  ur: string
}

// Each part has its own size vocabulary/labels (bazu: Size/Turn, kuf: Size 1/
// Size 2, button patti: Length/Width) instead of one shared list.
export interface PartDesignSizeConfig {
  size1Label: string
  size1Options: string[]
  size2Label: string
  size2Options: string[]
}

export interface PartDesignRowState extends PartDesignDefinition {
  size1: string
  size2: string
  designNo: string
}

// One selectable thumbnail in the part-design picker modal — `value` is the
// design number stored to `order_part_designs.design_no` once wired up.
export interface PartDesignImageOption {
  value: string
  src: string
}

export type RadioGroupName = "pocket" | "bain" | "collar" | "daman"

export interface RadioOptionDefinition {
  value: string
  label: string
}

// Tailoring Amt is deliberately not here -- it's computed from
// order_pricing_settings/button_types.price * Suit Qty (see
// use-shalwar-kameez-form.ts), not a tailor-entered order field.
export interface OrderAmounts {
  quantity: string
  deliveryDate: string
  clothAmount: string
  shillingAmt: string
  othersAmt: string
  advance: string
}

export interface ShalwarKameezFormState {
  clientNo: string
  bookDate: string
  // Book Date of the looked-up client's latest order ("" if none) -- display
  // only, not part of the unsaved-changes snapshot.
  lastOrderDate: string
  recordNo: string
  clientName: string
  phoneNo: string
  pBal: string
  measurements: Record<MeasurementKey, string>
  // Two unlabeled quick-entry boxes below Pancha — free-form numbers, no
  // fixed meaning (the tailor decides what goes in them per order). Saved
  // to shalwar_kameez_details.extra_no1/extra_no2 and printed in the order
  // sheet's measurements table (see lib/utils/order-sheet.ts).
  extraNo1: string
  extraNo2: string
  note: string
  basicChecks: Record<BasicCheckKey, boolean>
  styleFlags: Record<StyleFlagKey, boolean>
  partDesigns: PartDesignRowState[]
  radios: Record<RadioGroupName, string>
  // Picked button types (silai), any number of them.
  buttonTypes: string[]
  // Size quick-pick dropdowns shown alongside the Bain/Gala and Collar Type
  // radio rows — independent of `radios`; saved to
  // shalwar_kameez_details.bain_size / collar_size.
  bainSize: string
  collarSize: string
  order: OrderAmounts
  // Tailoring Amt (and the Suit Qty it was for) of a past order opened from
  // History; null = use the Settings price.
  savedTailoring: { amount: number; quantity: number } | null
  // Old order opened from History; Save files it as a new one.
  openedOrder: OpenedOrder | null
  // Order picked from the measurement history icon, shown beside the live measurements.
  previousOrder: { clientNo: string; order: LatestClientOrder; bookDate: string } | null
  statusMsg: string
  statusKind: StatusKind
}

export type StatusKind = "idle" | "loading" | "info" | "success" | "error"

// View-model rows handed to presentational components — each item already carries
// its own change handler so the components stay generic and stateless.
export interface MeasurementRow {
  key: MeasurementKey
  ur: string
  value: string
  onChange: (value: string) => void
}

export interface CheckboxItem {
  key: string
  label: string
  checked: boolean
  onChange: () => void
}

export interface RadioItem {
  value: string
  label: string
  checked: boolean
  onChange: () => void
}
