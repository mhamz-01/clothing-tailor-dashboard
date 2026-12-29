"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useRouter } from "next/navigation"
import { useRef, useState } from "react"
import { useClientLookup, type ClientIdentity } from "@/hooks/garment-order/use-client-lookup"
import { useGarmentBasePrices } from "@/hooks/garment-order/use-garment-base-prices"
import { usePrintWithSave } from "@/hooks/garment-order/use-print-with-save"
import { useStatusMessage } from "@/hooks/garment-order/use-status-message"
import { usePricingSettings } from "@/hooks/shalwar-kameez/use-pricing-settings"
import { changedMeasurementNames } from "@/lib/garments/measurement-history"
import { datesForSave } from "@/lib/garments/new-order-dates"
import { computeBilling, sumButtonPrices } from "@/lib/garments/billing"
import { buttonTypesFromDetails, createInitialValues, serializeDetails, serializePartDesigns, valuesFromRecord } from "@/lib/garments/form-values"
import {
  createGarmentOrder,
  deleteGarmentOrder,
  fetchGarmentOrder,
} from "@/lib/queries/garment-order-records"
import { fetchButtonTypePrices, fetchNextRecordNo } from "@/lib/queries/garment-orders"
import { queryKeys } from "@/lib/queries/keys"
import { errorMessage } from "@/lib/utils/error-message"
import { addDaysToDateInputValue, formatDueDate, todayDateInputValue } from "@/lib/utils/date"
import { buildGarmentOrderSheetHtml } from "@/lib/utils/garment-order-sheet"
import { clientDetailsError } from "@/lib/utils/client-details"
import { buildReceiptHtml, printReceiptHtml, type ReceiptData } from "@/lib/utils/receipt"
import type {
  CreateGarmentOrderInput,
  GarmentDefinition,
  GarmentFormValues,
  GarmentOrderFields,
  GarmentOrderRecord,
} from "@/types/garment-form"
import type { ClientRow } from "@/types/garment-order"
import type { HistoryOrder, MeasurementHistory, NewOrderDetails, OpenedOrder, PreviousMeasurements } from "@/types/order-history"
import type { StatusKind } from "@/types/shalwar-kameez"

interface FormState {
  clientNo: string
  clientName: string
  phoneNo: string
  bookDate: string
  // Book Date of the looked-up client's latest order of this garment ("" if
  // none) - display only, not part of the unsaved-changes snapshot.
  lastOrderDate: string
  pBal: string
  // "" shows the next Record No. preview; set once a record is saved/loaded.
  recordNo: string
  // The saved record currently on screen (what Delete removes), or null.
  loadedOrderId: number | null
  // Old order opened from History or by Record No.; Save files it as a new one.
  openedOrder: OpenedOrder | null
  // Order picked from the measurement history icon, shown beside the live measurements.
  previousOrder: GarmentOrderRecord | null
  values: GarmentFormValues
  order: GarmentOrderFields
}

type IdentityField = "clientNo" | "clientName" | "phoneNo" | "pBal" | "bookDate"

const NO_DEFAULTS = { defaultClothAmount: 0, defaultShillingAmount: 0, defaultOthersAmount: 0 }

function createInitialOrder(): GarmentOrderFields {
  return { quantity: "", deliveryDate: "", tailoringAmt: "", clothAmount: "", shillingAmt: "", othersAmt: "", advance: "" }
}

function createInitialState(def: GarmentDefinition): FormState {
  return {
    clientNo: "",
    clientName: "",
    phoneNo: "",
    bookDate: todayDateInputValue(),
    lastOrderDate: "",
    pBal: "0",
    recordNo: "",
    loadedOrderId: null,
    openedOrder: null,
    previousOrder: null,
    values: createInitialValues(def),
    order: createInitialOrder(),
  }
}

// What counts as "the tailor's own edits" for the Prev/Next discard warning -
// the record number and loaded-record pointer are bookkeeping, not edits.
function snapshotEditableState(s: FormState): string {
  return JSON.stringify({
    clientNo: s.clientNo,
    clientName: s.clientName,
    phoneNo: s.phoneNo,
    bookDate: s.bookDate,
    pBal: s.pBal,
    values: s.values,
    order: s.order,
  })
}

function comparePrevious(def: GarmentDefinition, order: GarmentOrderRecord, current: GarmentFormValues): PreviousMeasurements {
  const old = valuesFromRecord(def, order.details, order.partDesigns)
  const box = (column: string) => ({ previous: old.measurements[column] ?? "", current: current.measurements[column] ?? "" })
  return {
    recordNo: order.orderId,
    bookDate: order.bookDate,
    rows: def.measurements.map((m) => ({
      key: m.column,
      ur: m.ur,
      boxes: m.secondColumn ? [box(m.column), box(m.secondColumn)] : [box(m.column)],
    })),
    note: old.note,
    currentNote: current.note,
  }
}

function formatRupees(value: number): string {
  return `Rs ${value.toFixed(2)}`
}

// State and actions for one Waistcoat / Pant / Coat / Shirt order form. Every
// garment-specific fact comes from `def`; the same hook runs all four.
export function useGarmentOrderForm(def: GarmentDefinition) {
  const router = useRouter()
  const queryClient = useQueryClient()
  const status = useStatusMessage()
  const [state, setState] = useState<FormState>(() => createInitialState(def))
  // Snapshot of the form as last loaded/saved/cleared, to detect unsaved edits.
  const lastSnapshotRef = useRef(snapshotEditableState(state))
  // Snapshot of the record as it stands in the database (just saved, or opened by
  // Record No.); null for anything else, including a prefilled previous order.
  const savedSnapshotRef = useRef<string | null>(null)
  const [receiptPreviewOpen, setReceiptPreviewOpen] = useState(false)
  const [saveAsNewOpen, setSaveAsNewOpen] = useState(false)
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)

  const pricingSettingsQuery = usePricingSettings()
  const basePricesQuery = useGarmentBasePrices()
  const buttonPricesQuery = useQuery({
    queryKey: queryKeys.buttonPrices,
    queryFn: fetchButtonTypePrices,
    enabled: Boolean(def.buttonType),
  })
  const nextRecordNoQuery = useQuery({ queryKey: queryKeys.nextRecordNo, queryFn: fetchNextRecordNo })

  // ---- Derived values (never mirrored into state) ---------------------------
  const pricing = pricingSettingsQuery.data
  const recordNo = state.recordNo || (nextRecordNoQuery.data != null ? String(nextRecordNoQuery.data) : "")
  // Delivery Date follows Book Date + turnaround days until the tailor edits it.
  const deliveryDate =
    state.order.deliveryDate || (pricing ? addDaysToDateInputValue(state.bookDate, pricing.deliveryTurnaroundDays) : state.bookDate)
  const buttonPrice = sumButtonPrices(state.values.buttonTypes, buttonPricesQuery.data ?? [])
  const defaults = pricing ?? NO_DEFAULTS
  const baseTailoringAmount = basePricesQuery.data?.[def.key] ?? 0
  const billing = computeBilling(def, state.order, { baseTailoringAmount, defaults, buttonPrice })
  const saveDates = datesForSave(state.openedOrder, { bookDate: state.bookDate, deliveryDate }, pricing?.deliveryTurnaroundDays ?? null)
  // An opened old order's advance was paid for that order, so the new one starts without it.
  const clearedAdvance = state.openedOrder && !state.openedOrder.advanceEdited ? billing.advance : 0
  const saveBilling = { ...billing, advance: billing.advance - clearedAdvance, balance: billing.balance + clearedAdvance }
  const newOrder: NewOrderDetails | null = state.openedOrder && {
    ...saveDates,
    recordNo: nextRecordNoQuery.isFetching ? null : (nextRecordNoQuery.data ?? null),
    openedRecordNo: state.openedOrder.recordNo,
    total: billing.total,
    advance: saveBilling.advance,
    clearedAdvance,
    balance: saveBilling.balance,
  }
  const isPricingReady =
    pricingSettingsQuery.isSuccess && basePricesQuery.isSuccess && (!def.buttonType || buttonPricesQuery.isSuccess)

  // Old measurements belong to one client: hidden as soon as the Client No. differs.
  const sheetClientNo = state.clientNo.trim().toUpperCase()
  const previousMeasurements =
    state.previousOrder?.clientNo === sheetClientNo ? comparePrevious(def, state.previousOrder, state.values) : null
  const measurementHistory: MeasurementHistory = {
    clientNo: sheetClientNo,
    garmentType: def.key,
    openRecordNo: previousMeasurements?.recordNo ?? null,
    onPick: (entry) => {
      if (entry.kind !== "kameez_shalwar") update((prev) => ({ ...prev, previousOrder: entry.order }))
    },
    changedNames: (entry, older) =>
      entry.kind === "kameez_shalwar" || older.kind === "kameez_shalwar"
        ? []
        : changedMeasurementNames(comparePrevious(def, entry.order, valuesFromRecord(def, older.order.details, older.order.partDesigns))),
  }

  // ---- State helpers ---------------------------------------------------------
  // `baseline` marks the result as "not an unsaved edit" (loaded, saved, cleared).
  function update(updater: (prev: FormState) => FormState, options: { baseline?: boolean } = {}) {
    if (options.baseline) savedSnapshotRef.current = null
    setState((prev) => {
      const next = updater(prev)
      if (options.baseline) lastSnapshotRef.current = snapshotEditableState(next)
      return next
    })
  }

  // Blank form that keeps only Book Date, seeded with the given identity. The
  // Record No. preview refreshes because the explicit number is cleared.
  function startFresh(identity: ClientIdentity) {
    update((prev) => ({ ...createInitialState(def), bookDate: prev.bookDate, ...identity }), { baseline: true })
    void nextRecordNoQuery.refetch()
  }

  function clearForm(message = "Cleared", kind: StatusKind = "info") {
    update(() => createInitialState(def), { baseline: true })
    lookup.reset()
    status.flash(message, kind)
    void nextRecordNoQuery.refetch()
  }

  // Blank sheet for `client`: only Book Date survives from whoever was on screen.
  function blankSheetFor(client: ClientIdentity, bookDate: string): FormState {
    return {
      ...createInitialState(def),
      bookDate,
      clientNo: client.clientNo,
      clientName: client.clientName,
      phoneNo: client.phoneNo,
    }
  }

  function applyIdentity(client: ClientRow, keepValues: boolean) {
    update(
      (prev) =>
        keepValues
          ? { ...prev, clientNo: client.clientNo, clientName: client.clientName, phoneNo: client.phoneNo }
          : blankSheetFor(client, prev.bookDate),
      { baseline: true }
    )
    status.flash("Client found.", "success")
  }

  function hasUnsavedChanges(): boolean {
    return snapshotEditableState(state) !== lastSnapshotRef.current
  }

  const lookup = useClientLookup({
    garment: def.key,
    identity: { clientNo: state.clientNo, clientName: state.clientName, phoneNo: state.phoneNo },
    applyClient: (client) => update((prev) => blankSheetFor(client, prev.bookDate), { baseline: true }),
    applyLatestOrder: (order) =>
      update(
        (prev) => ({
          ...prev,
          recordNo: String(order.orderId),
          loadedOrderId: order.orderId,
          lastOrderDate: order.bookDate,
          values: valuesFromRecord(def, order.details, order.partDesigns),
        }),
        { baseline: true }
      ),
    applyIdentity,
    startFresh,
    onActiveClientDeleted: () => clearForm("Client deleted — form cleared."),
    hasUnsavedChanges,
    flash: status.flash,
  })

  // ---- Field setters ---------------------------------------------------------
  function setField(field: IdentityField, value: string) {
    update((prev) => ({ ...prev, [field]: value }))
  }

  // Editing the Record No. box is how Search by Record No. is driven, so it
  // detaches the form from whichever saved record was loaded.
  function setRecordNo(value: string) {
    update((prev) => ({ ...prev, recordNo: value, loadedOrderId: null }))
  }

  function setMeasurement(column: string, value: string) {
    update((prev) => ({ ...prev, values: { ...prev.values, measurements: { ...prev.values.measurements, [column]: value } } }))
  }

  function setOption(column: string, value: string) {
    update((prev) => ({ ...prev, values: { ...prev.values, options: { ...prev.values.options, [column]: value } } }))
  }

  function toggleFlag(code: string) {
    update((prev) => {
      const flags = prev.values.flags.includes(code) ? prev.values.flags.filter((flag) => flag !== code) : [...prev.values.flags, code]
      return { ...prev, values: { ...prev.values, flags } }
    })
  }

  function toggleButtonType(code: string) {
    update((prev) => {
      const picked = prev.values.buttonTypes
      const buttonTypes = picked.includes(code) ? picked.filter((c) => c !== code) : [...picked, code]
      return { ...prev, values: { ...prev.values, buttonTypes } }
    })
  }

  function setNote(note: string) {
    update((prev) => ({ ...prev, values: { ...prev.values, note } }))
  }

  function updatePart(index: number, field: "size1" | "size2" | "designNo", value: string) {
    update((prev) => {
      const parts = prev.values.parts.slice()
      parts[index] = { ...parts[index], [field]: value }
      return { ...prev, values: { ...prev.values, parts } }
    })
  }

  function setOrderField(key: keyof GarmentOrderFields, value: string) {
    update((prev) => ({
      ...prev,
      order: { ...prev.order, [key]: value },
      ...(key === "advance" && prev.openedOrder && { openedOrder: { ...prev.openedOrder, advanceEdited: true } }),
    }))
  }

  // ---- Save / search / delete ------------------------------------------------
  const createMutation = useMutation({
    mutationFn: (input: CreateGarmentOrderInput) => createGarmentOrder(def.key, input),
    onSuccess: (_orderId, input) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.garmentLatestOrder(def.key, input.clientNo) })
      void queryClient.invalidateQueries({ queryKey: queryKeys.clientByNo(input.clientNo) })
      queryClient.removeQueries({ queryKey: queryKeys.clientOrdersOfClient(input.clientNo) })
      void queryClient.invalidateQueries({ queryKey: queryKeys.nextRecordNo })
    },
  })

  function getSaveError(): string | null {
    const clientError = clientDetailsError(state)
    if (clientError) return clientError
    if (!state.bookDate) return "Book Date is required."
    if (!isPricingReady) return "Pricing settings are still loading — try again in a moment."
    if (saveBilling.advance > saveBilling.total) return "Advance can't be more than the total."
    return null
  }

  // Resolves to the new Record No., or null if nothing was saved.
  // Save button. An opened old order asks first, since saving files a new one.
  function requestSave() {
    if (createMutation.isPending) return
    if (!state.openedOrder) return void handleSave()
    const problem = getSaveError()
    if (problem) return status.flash(problem, "error")
    void nextRecordNoQuery.refetch()
    setSaveAsNewOpen(true)
  }

  function confirmSaveAsNew() {
    setSaveAsNewOpen(false)
    void handleSave()
  }

  async function handleSave(): Promise<number | null> {
    const problem = getSaveError()
    if (problem) {
      status.flash(problem, "error")
      return null
    }
    const clientNo = state.clientNo.trim().toUpperCase()
    const clientName = state.clientName.trim()
    const phoneNo = state.phoneNo.trim()

    const input: CreateGarmentOrderInput = {
      clientNo,
      clientName,
      phoneNo,
      quantity: billing.quantity,
      bookDate: saveDates.bookDate,
      deliveryDate: saveDates.deliveryDate,
      tailoringAmount: billing.tailoringAmount,
      clothAmount: billing.clothAmount,
      shillingAmt: billing.shillingAmt,
      othersAmt: billing.othersAmt,
      advanceAmt: saveBilling.advance,
      details: serializeDetails(def, state.values),
      partDesigns: def.hasPartDesigns ? serializePartDesigns(state.values) : [],
    }

    status.flash("Saving order…", "loading")
    try {
      const orderId = await createMutation.mutateAsync(input)
      const asSaved = (prev: FormState): FormState => ({
        ...prev,
        recordNo: String(orderId),
        loadedOrderId: orderId,
        openedOrder: null,
        ...(prev.openedOrder && { bookDate: saveDates.bookDate, order: { ...prev.order, deliveryDate: saveDates.deliveryDate, ...(clearedAdvance > 0 && { advance: "" }) } }),
      })
      update(asSaved, { baseline: true })
      savedSnapshotRef.current = snapshotEditableState(asSaved(state))
      lookup.registerClient(clientNo, clientName)
      status.flash(`Order saved — Record ${orderId}`, "success")
      return orderId
    } catch (error) {
      status.flash(`Not saved. ${errorMessage(error)}`, "error")
      return null
    }
  }

  // Puts a saved order on the sheet, billing included. The stored Others Amt
  // already contains the button types' prices, which are added back by
  // computeBilling, so they are subtracted here first.
  async function showRecord(record: GarmentOrderRecord, lastOrderDate: string) {
    let recordButtonPrice = 0
    if (def.buttonType) {
      const prices = await queryClient.ensureQueryData({ queryKey: queryKeys.buttonPrices, queryFn: fetchButtonTypePrices })
      recordButtonPrice = sumButtonPrices(buttonTypesFromDetails(def, record.details), prices)
    }

    const withRecord = (prev: FormState): FormState => ({
      ...prev,
      clientNo: record.clientNo,
      clientName: record.clientName,
      phoneNo: record.phoneNo,
      bookDate: record.bookDate,
      lastOrderDate,
      recordNo: String(record.orderId),
      loadedOrderId: record.orderId,
      openedOrder: { recordNo: record.orderId, bookDate: record.bookDate, deliveryDate: record.deliveryDate, advanceEdited: false },
      values: valuesFromRecord(def, record.details, record.partDesigns),
      order: {
        quantity: String(record.quantity),
        deliveryDate: record.deliveryDate,
        tailoringAmt: String(record.tailoringAmount),
        clothAmount: String(record.clothAmount),
        shillingAmt: String(record.shillingAmt),
        othersAmt: String(Math.max(0, record.othersAmt - recordButtonPrice)),
        advance: String(record.advanceAmt),
      },
    })
    update(withRecord, { baseline: true })
    savedSnapshotRef.current = snapshotEditableState(withRecord(state))
    lookup.registerClient(record.clientNo, record.clientName)
  }

  // Opens the saved order whose Record No. is typed in the strip.
  async function handleSearchRecord() {
    const orderId = Number.parseInt(state.recordNo, 10)
    if (!Number.isInteger(orderId) || orderId < 1) return status.flash("Enter a Record No. to search.", "error")

    status.flash("Searching…", "loading")
    try {
      const record = await fetchGarmentOrder(def.key, orderId)
      if (!record) return status.flash(`No ${def.titleEn} record ${orderId} found.`, "error")
      // A searched record isn't necessarily the client's latest one.
      await showRecord(record, "")
      status.flash(`Record ${record.orderId} loaded.`, "success")
    } catch (error) {
      status.flash(errorMessage(error), "error")
    }
  }

  async function handleOpenOrder(entry: HistoryOrder, latestBookDate: string) {
    if (entry.kind === "kameez_shalwar") return
    try {
      await showRecord(entry.order, latestBookDate)
      // No toast: it would cover the History strip, which already names the order.
      status.dismiss()
    } catch (error) {
      status.flash(errorMessage(error), "error")
    }
  }

  function handleDelete() {
    if (state.loadedOrderId === null) return status.flash("Save or search for a record first.", "error")
    setDeleteConfirmOpen(true)
  }

  async function confirmDelete() {
    const orderId = state.loadedOrderId
    setDeleteConfirmOpen(false)
    if (orderId === null) return
    try {
      await deleteGarmentOrder(def.key, orderId)
      queryClient.removeQueries({ queryKey: queryKeys.garmentLatestOrder(def.key, state.clientNo.trim().toUpperCase()) })
      queryClient.removeQueries({ queryKey: queryKeys.clientOrdersOfClient(state.clientNo.trim().toUpperCase()) })
      clearForm(`Record ${orderId} deleted.`, "success")
    } catch (error) {
      status.flash(errorMessage(error), "error")
    }
  }

  // ---- Printing --------------------------------------------------------------
  // After a save (`savedRecordNo` given), print the dates and advance it was saved
  // with, not the ones on screen before.
  function buildReceipt(savedRecordNo?: string): ReceiptData {
    const shown = savedRecordNo ? saveBilling : billing
    return {
      recordNo: savedRecordNo ?? recordNo,
      clientNo: state.clientNo,
      clientName: state.clientName,
      bookDate: formatDueDate(savedRecordNo ? saveDates.bookDate : state.bookDate),
      quantity: String(shown.quantity),
      deliveryDate: formatDueDate(savedRecordNo ? saveDates.deliveryDate : deliveryDate),
      garmentLabel: def.titleEn,
      quantityLabel: def.quantityLabel,
      showOthersAmt: def.showOthersAmt,
      tailoringAmount: formatRupees(shown.tailoringAmount),
      clothAmount: formatRupees(shown.clothAmount),
      shillingAmt: formatRupees(shown.shillingAmt),
      othersAmt: formatRupees(shown.othersAmt),
      total: formatRupees(shown.total),
      advance: formatRupees(shown.advance),
      balance: formatRupees(shown.balance),
    }
  }

  const printFlow = usePrintWithSave({
    isAlreadySaved: () => savedSnapshotRef.current === snapshotEditableState(state),
    isSaving: createMutation.isPending,
    getClientError: () => clientDetailsError(state),
    getSaveError,
    save: handleSave,
    onAsk: () => {
      if (state.openedOrder) void nextRecordNoQuery.refetch()
    },
    buildReceipt,
    buildSheet: (savedRecordNo) =>
      buildGarmentOrderSheetHtml({
        definition: def,
        values: state.values,
        billing: savedRecordNo ? saveBilling : billing,
        recordNo: savedRecordNo ?? recordNo,
        clientNo: state.clientNo,
        clientName: state.clientName,
        phoneNo: state.phoneNo,
        bookDate: formatDueDate(savedRecordNo ? saveDates.bookDate : state.bookDate),
        deliveryDate: formatDueDate(savedRecordNo ? saveDates.deliveryDate : deliveryDate),
      }),
    flash: status.flash,
  })

  // Built only while the preview is open (it embeds the page origin for the logo).
  const receiptHtml = receiptPreviewOpen ? buildReceiptHtml(buildReceipt()) : ""

  function openReceiptPreview() {
    const problem = clientDetailsError(state)
    if (problem) return status.flash(problem, "error")
    setReceiptPreviewOpen(true)
  }

  function confirmPrintReceipt() {
    printReceiptHtml(receiptHtml).catch((error) => status.flash(`Not printed. ${errorMessage(error)}`, "error"))
    setReceiptPreviewOpen(false)
  }

  return {
    state,
    recordNo,
    deliveryDate,
    billing,
    // Placeholders for blank amount boxes (what applies if left empty).
    placeholders: {
      tailoringAmt: baseTailoringAmount * billing.quantity,
      clothAmount: defaults.defaultClothAmount,
      shillingAmt: defaults.defaultShillingAmount,
      othersAmt: defaults.defaultOthersAmount,
    },
    status,
    lookup,

    setField,
    setRecordNo,
    setMeasurement,
    setOption,
    toggleFlag,
    toggleButtonType,
    setNote,
    updatePart,
    setOrderField,

    clearForm,
    hasUnsavedChanges,
    requestSave,
    newOrder,
    saveAsNewOpen,
    cancelSaveAsNew: () => setSaveAsNewOpen(false),
    confirmSaveAsNew,
    handleSearchRecord,
    printFlow,
    orderHistory: { onOpen: handleOpenOrder, hasUnsavedChanges },
    measurementHistory,
    previousMeasurements,
    closePreviousMeasurements: () => update((prev) => ({ ...prev, previousOrder: null })),
    handleExit: () => router.push("/tailor/categories"),

    deleteConfirmOpen,
    handleDelete,
    confirmDelete,
    cancelDelete: () => setDeleteConfirmOpen(false),
    canDelete: state.loadedOrderId !== null,

    receiptPreviewOpen,
    receiptHtml,
    openReceiptPreview,
    closeReceiptPreview: () => setReceiptPreviewOpen(false),
    confirmPrintReceipt,
  }
}
