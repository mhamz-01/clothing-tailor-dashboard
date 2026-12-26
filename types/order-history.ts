import type { GarmentKey, GarmentOrderRecord } from "@/types/garment-form"
import type { ClientOrderSummary, LatestClientOrder } from "@/types/garment-order"

// garment_type_enum values: which sheet's orders a history list holds.
export type HistoryGarmentType = "kameez_shalwar" | GarmentKey

// One past order with everything it was made to. Shalwar Kameez keeps its own
// record shape; the other four garments share GarmentOrderRecord.
export type HistoryOrder =
  | { kind: "kameez_shalwar"; summary: ClientOrderSummary; order: LatestClientOrder }
  | { kind: GarmentKey; summary: ClientOrderSummary; order: GarmentOrderRecord }

// What the Last Order dropdown needs from the form it sits on.
export interface OrderHistoryActions {
  // Puts a past order on the sheet, replacing what is there. `latestBookDate` is
  // the client's newest order's Book Date (what the Last Order field keeps showing).
  onOpen: (order: HistoryOrder, latestBookDate: string) => void
  hasUnsavedChanges: () => boolean
}

// Old measurements shown beside the live ones, each box paired with the live
// value so differences can be marked.
export interface PreviousMeasurements {
  recordNo: number
  bookDate: string
  // `ur: null` = the two unlabelled extra boxes on the Shalwar Kameez sheet.
  rows: { key: string; ur: string | null; boxes: { previous: string; current: string }[] }[]
  note: string
  currentNote: string
}

// What the measurements panel's history icon needs from the form it sits on.
export interface MeasurementHistory {
  // Normalized Client No. ("" or incomplete = icon disabled).
  clientNo: string
  garmentType: HistoryGarmentType
  // Record whose old measurements are open beside the live ones, if any.
  openRecordNo: number | null
  onPick: (order: HistoryOrder) => void
  // Measurements that changed in `order` compared with `older`.
  changedNames: (order: HistoryOrder, older: HistoryOrder) => string[]
}

export interface OrderDates {
  bookDate: string
  deliveryDate: string
}

// The saved order that is open on the sheet, with the dates it was saved under.
export interface OpenedOrder extends OrderDates {
  recordNo: number
  // The tailor typed in the Advance box, so its amount belongs to the new order.
  advanceEdited: boolean
}

// What "Save as a new order?" shows before an opened old order is saved again.
export interface NewOrderDetails extends OrderDates {
  // null while the next number is being looked up.
  recordNo: number | null
  openedRecordNo: number
  total: number
  advance: number
  // The old order's advance, left out of the new one; 0 = nothing left out.
  clearedAdvance: number
  balance: number
}
