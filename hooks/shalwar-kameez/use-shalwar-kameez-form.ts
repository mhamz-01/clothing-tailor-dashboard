"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useRouter } from "next/navigation"
import { useCallback, useRef, useState } from "react"
import { usePrintWithSave } from "@/hooks/garment-order/use-print-with-save"
import { useButtonPrices } from "@/hooks/shalwar-kameez/use-button-prices"
import { usePricingSettings } from "@/hooks/shalwar-kameez/use-pricing-settings"
import { createShalwarKameezOrder, fetchButtonTypePrices, fetchLatestOrderForClient, fetchNextRecordNo, searchClients } from "@/lib/queries/garment-orders"
import { queryKeys } from "@/lib/queries/keys"
import {
  BAIN_GALA_OPTIONS,
  BASIC_CHECKS,
  BUTTON_TYPE_OPTIONS,
  CLIENT_NO_PATTERN,
  COLLAR_OPTIONS,
  DAMAN_OPTIONS,
  FIVE_BUTTONS_CHECK,
  MEASUREMENTS,
  PART_DESIGNS,
  PART_TYPE_DB_CODES,
  POCKET_OPTIONS,
  RETIRED_BUTTON_TYPE_OPTIONS,
  STYLE_FLAGS,
  STYLE_FLAG_DB_CODES,
  VALID_COLLAR_TYPE_CODES,
  withRetiredChoice,
} from "@/lib/constants/shalwar-kameez"
import { changedMeasurementNames } from "@/lib/garments/measurement-history"
import { sumButtonPrices } from "@/lib/garments/billing"
import { datesForSave } from "@/lib/garments/new-order-dates"
import { valuesFromOrder } from "@/lib/garments/shalwar-kameez-values"
import { errorMessage } from "@/lib/utils/error-message"
import { addDaysToDateInputValue, formatDueDate, todayDateInputValue } from "@/lib/utils/date"
import { clientDetailsError } from "@/lib/utils/client-details"
import { buildReceiptHtml, printReceiptHtml, type ReceiptData } from "@/lib/utils/receipt"
import { buildShalwarKameezSheetHtml } from "@/lib/utils/shalwar-kameez-sheet"
import type {
  BasicCheckKey,
  OrderAmounts,
  RadioGroupName,
  RadioOptionDefinition,
  ShalwarKameezFormState,
  StatusKind,
  StyleFlagKey,
} from "@/types/shalwar-kameez"
import type {
  ClientRow,
  CreateShalwarKameezOrderInput,
  LatestClientOrder,
  OrderPricingSettings,
  PartDesignInput,
} from "@/types/garment-order"
import type { HistoryOrder, MeasurementHistory, NewOrderDetails, PreviousMeasurements } from "@/types/order-history"

function createInitialState(): ShalwarKameezFormState {
  return {
    clientNo: "",
    bookDate: todayDateInputValue(),
    lastOrderDate: "",
    recordNo: "",
    clientName: "",
    phoneNo: "",
    pBal: "0",
    measurements: { lambai: "", chaati: "", bazu: "", teera: "", collarM: "", kamar: "", daman: "", shalwarLambai: "", pancha: "" },
    extraNo1: "",
    extraNo2: "",
    note: "",
    basicChecks: { isLargeButtons: false, shalwarZip: false },
    styleFlags: {
      kafDboty: false,
      btnDboty: false,
      noLbl: false,
      kajPatti: false,
      twoJeb: false,
      noJeb: false,
      fiveBtn: false,
      fancyButton: false,
      shoulderDown: false,
    },
    partDesigns: PART_DESIGNS.map((definition) => ({ ...definition, size1: "", size2: "", designNo: "" })),
    radios: { pocket: "", bain: "", collar: "", daman: "" },
    buttonTypes: [],
    bainSize: "",
    collarSize: "",
    order: { quantity: "", deliveryDate: "", clothAmount: "", shillingAmt: "", othersAmt: "", advance: "" },
    savedTailoring: null,
    openedOrder: null,
    previousOrder: null,
    statusMsg: "",
    statusKind: "idle",
  }
}

function toAmount(value: string): number {
  const parsed = parseFloat(value)
  return Number.isNaN(parsed) ? 0 : parsed
}

// Blank means "not overridden" -> use the Settings default; anything typed
// (including 0) is the tailor's own value and wins.
function amountOrDefault(value: string, fallback: number): number {
  return value.trim() === "" ? fallback : toAmount(value)
}

function toNullableNumber(value: string): number | null {
  if (value.trim() === "") return null
  const parsed = parseFloat(value)
  return Number.isNaN(parsed) ? null : parsed
}

function toNullableInt(value: string): number | null {
  if (value.trim() === "") return null
  const parsed = parseInt(value, 10)
  return Number.isNaN(parsed) ? null : parsed
}

// Part-design size1/size2 are free text (fraction values like "1 1/4",
// or Jaib's dimension pairs like "4x4 1/2") -- no parseFloat, just an
// empty-string-to-null normalization, same shape as toNullableNumber/
// toNullableInt above.
function toNullableString(value: string): string | null {
  return value.trim() === "" ? null : value
}

interface ClientNoValidation {
  status: "idle" | "checking" | "ok" | "invalid_format" | "existing"
  message: string
}

interface AsyncClientNoResult {
  normalized: string
  status: "ok" | "existing"
  message: string
}

// Session-only Prev/Next history: clients loaded into the form this
// session, in visit order, with a pointer at the currently-displayed one --
// browser back/forward semantics, not every client in the database.
interface ClientHistoryState {
  entries: string[]
  index: number
}

function computeDeliveryDate(bookDate: string, settings: OrderPricingSettings | null): string | null {
  return settings ? addDaysToDateInputValue(bookDate, settings.deliveryTurnaroundDays) : null
}

// Curated subset of form state that counts as "the tailor's own edits" --
// recordNo/statusMsg/statusKind are system/UI bookkeeping the tailor never
// typed, so they're excluded from the unsaved-changes comparison Prev/Next
// uses (see lastSnapshotRef below).
function snapshotEditableState(s: ShalwarKameezFormState): string {
  return JSON.stringify({
    clientNo: s.clientNo,
    bookDate: s.bookDate,
    clientName: s.clientName,
    phoneNo: s.phoneNo,
    pBal: s.pBal,
    measurements: s.measurements,
    extraNo1: s.extraNo1,
    extraNo2: s.extraNo2,
    note: s.note,
    basicChecks: s.basicChecks,
    styleFlags: s.styleFlags,
    partDesigns: s.partDesigns,
    radios: s.radios,
    buttonTypes: s.buttonTypes,
    bainSize: s.bainSize,
    collarSize: s.collarSize,
    order: s.order,
  })
}

function comparePrevious(
  order: LatestClientOrder,
  bookDate: string,
  current: Pick<ShalwarKameezFormState, "measurements" | "extraNo1" | "extraNo2" | "note">
): PreviousMeasurements {
  const old = valuesFromOrder(order)
  return {
    recordNo: order.recordNo,
    bookDate,
    rows: [
      ...MEASUREMENTS.map(({ key, ur }) => ({
        key,
        ur,
        boxes: [{ previous: old.measurements[key], current: current.measurements[key] }],
      })),
      {
        key: "extra",
        ur: null,
        boxes: [
          { previous: old.extraNo1, current: current.extraNo1 },
          { previous: old.extraNo2, current: current.extraNo2 },
        ],
      },
    ],
    note: old.note,
    currentNote: current.note,
  }
}

export function useShalwarKameezForm() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const [state, setState] = useState<ShalwarKameezFormState>(createInitialState)
  const [asyncClientNoResult, setAsyncClientNoResult] = useState<AsyncClientNoResult | null>(null)
  const [isCheckingClientNo, setIsCheckingClientNo] = useState(false)
  // Client No reached via search, or typed by hand and matched to an existing
  // client, is known to already exist -- no need to re-run the existence
  // check against it again (e.g. on save).
  const searchMatchedClientNoRef = useRef<string | null>(null)
  // Whose measurements/options are on the sheet. Not the same as the Client No.
  // box, which can hold a number that was typed but not looked up yet.
  const sheetClientNoRef = useRef<string | null>(null)
  // Bumped whenever the sheet changes hands, so a slow load for one client can't
  // land on the sheet after the tailor has moved on to another.
  const loadSeqRef = useRef(0)
  // Delivery Date auto-fills from Book Date + the settings page's turnaround
  // days until the tailor hand-edits it for this particular order (see
  // updateOrderField/updateBookDate below) -- a ref since it's only ever read
  // inside event handlers, never used to drive a reactive effect.
  const deliveryDateTouchedRef = useRef(false)
  const [saveAsNewOpen, setSaveAsNewOpen] = useState(false)
  // Snapshot taken every time the form is populated from something other
  // than the tailor's own typing (client loaded, cleared, or just saved) --
  // compared against the live state to decide whether Prev/Next needs to
  // warn before discarding in-progress edits (see hasUnsavedChanges).
  const lastSnapshotRef = useRef(snapshotEditableState(state))
  // Snapshot of the order as last saved, or null once another client/blank form
  // replaces it -- lets Print skip its "save this too?" question for an order
  // that is already on file (saving again would file a duplicate record).
  const savedSnapshotRef = useRef<string | null>(null)
  const [clientHistory, setClientHistory] = useState<ClientHistoryState>({ entries: [], index: -1 })
  const [pendingNav, setPendingNav] = useState<"prev" | "next" | null>(null)
  const [receiptPreviewOpen, setReceiptPreviewOpen] = useState(false)
  // Open when a Client Name/Phone No search comes back with more than one
  // client (see handleSearchClientName/handleSearchPhone) -- `kind` records
  // which search triggered it, since only a phone match also loads the
  // picked client's latest order (see handleSelectClientMatch).
  const [clientMatchPicker, setClientMatchPicker] = useState<{ kind: "name" | "phone"; matches: ClientRow[] } | null>(null)

  const buttonPricesQuery = useButtonPrices()
  const pricingSettingsQuery = usePricingSettings()
  const nextRecordNoQuery = useQuery({ queryKey: queryKeys.nextRecordNo, queryFn: fetchNextRecordNo })
  const pricingSettings = pricingSettingsQuery.data ?? null

  // Fills in the still-blank Record No./Delivery Date the first time their
  // settings arrive -- a render-time state adjustment (see
  // https://react.dev/learn/you-might-not-need-an-effect#adjusting-some-state-when-a-prop-changes)
  // rather than a useEffect, since it's a one-off reaction to data becoming
  // available rather than an ongoing sync.
  const [initialDefaultsApplied, setInitialDefaultsApplied] = useState(false)
  if (!initialDefaultsApplied && nextRecordNoQuery.data != null && pricingSettings) {
    setInitialDefaultsApplied(true)
    const computed = computeDeliveryDate(state.bookDate, pricingSettings)
    setState((prev) => {
      const next: ShalwarKameezFormState = {
        ...prev,
        recordNo: prev.recordNo || String(nextRecordNoQuery.data),
        order: !prev.order.deliveryDate && computed ? { ...prev.order, deliveryDate: computed } : prev.order,
      }
      lastSnapshotRef.current = snapshotEditableState(next)
      return next
    })
  }

  // Others Amt folds in the picked Button Types' prices (client request --
  // it used to live inside Tailoring Amt instead, see tailoringAmount below).
  // Others Amt is also a plain tailor-editable field, so the injected amount
  // has to coexist with whatever they've typed on top of it -- tracked as a
  // delta against what was last applied, same render-time-adjustment idiom
  // as the block above, rather than a useEffect. Driven off the live
  // buttonTypes + buttonPrices rather than the click that set them, so it
  // self-corrects the same way regardless of *how* a type got selected
  // (a click, loading a client's previous order, Prev/Next) and once
  // buttonPrices (loaded async) actually arrives.
  const [lastAppliedButton, setLastAppliedButton] = useState<{ code: string; price: number } | null>(null)
  if (buttonPricesQuery.isSuccess) {
    const currentButtonPrice = sumButtonPrices(state.buttonTypes, buttonPricesQuery.data)
    const pickedButtons = state.buttonTypes.join()
    if (!lastAppliedButton || lastAppliedButton.code !== pickedButtons || lastAppliedButton.price !== currentButtonPrice) {
      const delta = currentButtonPrice - (lastAppliedButton?.price ?? 0)
      setLastAppliedButton({ code: pickedButtons, price: currentButtonPrice })
      setState((prev) => {
        const updatedOthersAmt = amountOrDefault(prev.order.othersAmt, pricingSettings?.defaultOthersAmount ?? 0) + delta
        const next = { ...prev, order: { ...prev.order, othersAmt: updatedOthersAmt === 0 ? "" : String(updatedOthersAmt) } }
        // This adjustment isn't the tailor's edit: a form with nothing unsaved stays that way.
        if (lastSnapshotRef.current === snapshotEditableState(prev)) lastSnapshotRef.current = snapshotEditableState(next)
        return next
      })
    }
  }

  const createOrderMutation = useMutation({
    mutationFn: createShalwarKameezOrder,
    onSuccess: (_orderId, input) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.clientLatestOrder(input.clientNo) })
      queryClient.invalidateQueries({ queryKey: queryKeys.clientByNo(input.clientNo) })
      queryClient.removeQueries({ queryKey: queryKeys.clientOrdersOfClient(input.clientNo) })
      queryClient.invalidateQueries({ queryKey: queryKeys.nextRecordNo })
    },
  })

  // Cached client-row/latest-order lookups -- revisiting a client already
  // seen this session (Prev/Next, or re-typing/re-searching the same one)
  // resolves straight from cache instead of hitting Supabase again.
  async function fetchClientRowCached(clientNo: string): Promise<ClientRow | null> {
    const rows = await queryClient.fetchQuery({
      queryKey: queryKeys.clientByNo(clientNo),
      queryFn: () => searchClients({ clientNo }),
      staleTime: 5 * 60 * 1000,
    })
    return rows[0] ?? null
  }

  function fetchLatestOrderCached(clientNo: string): Promise<LatestClientOrder | null> {
    return queryClient.fetchQuery({
      queryKey: queryKeys.clientLatestOrder(clientNo),
      queryFn: () => fetchLatestOrderForClient(clientNo),
      staleTime: 5 * 60 * 1000,
    })
  }

  function claimSheet(clientNo: string | null): number {
    sheetClientNoRef.current = clientNo
    loadSeqRef.current += 1
    return loadSeqRef.current
  }

  // Blank sheet for `client`: only Book Date (and the status toast) survives
  // from whoever was on screen before. Pair with setLastAppliedButton(null),
  // since the button price it tracks is wiped along with Others Amt.
  function blankSheetFor(client: { clientNo: string; clientName: string; phoneNo: string }, prev: ShalwarKameezFormState): ShalwarKameezFormState {
    const fresh = createInitialState()
    // Read from the cache, not this render: a search started before Settings
    // finished loading still holds the old, empty values when it gets here.
    const settings = queryClient.getQueryData<OrderPricingSettings>(queryKeys.pricingSettings) ?? null
    const nextRecordNo = queryClient.getQueryData<number>(queryKeys.nextRecordNo)
    const computed = computeDeliveryDate(prev.bookDate, settings)
    return {
      ...fresh,
      bookDate: prev.bookDate,
      recordNo: nextRecordNo != null ? String(nextRecordNo) : "",
      clientNo: client.clientNo,
      clientName: client.clientName,
      phoneNo: client.phoneNo,
      statusMsg: prev.statusMsg,
      statusKind: prev.statusKind,
      order: computed ? { ...fresh.order, deliveryDate: computed } : fresh.order,
    }
  }

  // Appends a newly-visited client to the Prev/Next history, branching off
  // (discarding any forward entries) if the tailor had stepped back and then
  // looked up someone new -- standard browser back/forward semantics.
  function pushClientHistory(clientNo: string) {
    setClientHistory((prev) => {
      if (prev.entries[prev.index] === clientNo) return prev
      const entries = [...prev.entries.slice(0, prev.index + 1), clientNo]
      return { entries, index: entries.length - 1 }
    })
  }

  const canGoPrev = clientHistory.index > 0
  const canGoNext = clientHistory.index >= 0 && clientHistory.index < clientHistory.entries.length - 1

  // Merges an existing client's most recent order into the form -- shared by
  // a fresh Client No match, Name/Phone search, Add Client's "already on
  // file" pick, and Prev/Next stepping to a history entry.
  function applyLatestOrder(data: LatestClientOrder) {
    savedSnapshotRef.current = null
    setState((prev) => {
      const next: ShalwarKameezFormState = {
        ...prev,
        recordNo: String(data.recordNo),
        lastOrderDate: data.bookDate,
        clientName: data.clientName,
        phoneNo: data.phoneNo,
        ...valuesFromOrder(data),
      }
      lastSnapshotRef.current = snapshotEditableState(next)
      return next
    })
  }

  // Loads a client's identity + most recent order into the form, from cache
  // when possible -- shared by a fresh Client No match/Add-Client pick and
  // by Prev/Next stepping to an already-visited entry. `knownClient` skips
  // the row lookup (and primes the cache with it) when the caller already
  // has it in hand, e.g. picked from Add Client's match table.
  async function loadClientIntoForm(clientNo: string, knownClient?: ClientRow) {
    searchMatchedClientNoRef.current = clientNo
    loadSeqRef.current += 1
    let seq = loadSeqRef.current
    if (knownClient) queryClient.setQueryData(queryKeys.clientByNo(clientNo), [knownClient])
    setAsyncClientNoResult({ normalized: clientNo, status: "existing", message: "Loading client…" })

    try {
      const client = knownClient ?? (await fetchClientRowCached(clientNo))
      if (seq !== loadSeqRef.current) return
      if (!client) {
        setAsyncClientNoResult({ normalized: clientNo, status: "existing", message: "Client not found." })
        return
      }

      seq = claimSheet(clientNo)
      savedSnapshotRef.current = null
      deliveryDateTouchedRef.current = false
      setLastAppliedButton(null)
      setState((prev) => {
        const next = blankSheetFor({ clientNo, clientName: client.clientName, phoneNo: client.phoneNo }, prev)
        lastSnapshotRef.current = snapshotEditableState(next)
        return next
      })
      setAsyncClientNoResult({
        normalized: clientNo,
        status: "existing",
        message: `Existing client — ${client.clientName}. Loading previous order…`,
      })

      const latest = await fetchLatestOrderCached(clientNo)
      if (seq !== loadSeqRef.current) return
      if (latest) {
        applyLatestOrder(latest)
        setAsyncClientNoResult({
          normalized: clientNo,
          status: "existing",
          message: `Existing client — ${client.clientName}. Loaded previous order.`,
        })
      } else {
        setAsyncClientNoResult({
          normalized: clientNo,
          status: "existing",
          message: `Existing client — ${client.clientName}. No previous order on file.`,
        })
      }
    } catch (error) {
      flashStatus(errorMessage(error), "error")
    }
  }

  // Client No only gets checked against the DB on an explicit Enter press --
  // not on every keystroke. Typing a Client No is shared between two
  // different intents (looking up a returning client here vs. picking a
  // fresh ID in Add Client), so this box stays passive until the tailor
  // confirms what they typed.
  async function handleSearchClientNo() {
    const trimmed = state.clientNo.trim()
    if (!trimmed) return
    if (!CLIENT_NO_PATTERN.test(trimmed)) return
    const normalized = trimmed.toUpperCase()

    if (searchMatchedClientNoRef.current === normalized) {
      setAsyncClientNoResult({ normalized, status: "ok", message: "" })
      return
    }

    setIsCheckingClientNo(true)
    try {
      const client = await fetchClientRowCached(normalized)
      if (!client) {
        searchMatchedClientNoRef.current = normalized
        setAsyncClientNoResult({ normalized, status: "ok", message: "" })
        resetFormKeepingIdentity({ clientNo: normalized, clientName: "", phoneNo: "" })
        return
      }
      await loadClientIntoForm(normalized, client)
      pushClientHistory(normalized)
    } catch (error) {
      flashStatus(errorMessage(error), "error")
    } finally {
      setIsCheckingClientNo(false)
    }
  }

  // Wipes everything back to blank except Book Date, then re-seeds Client
  // No/Name/Phone with whatever identity the caller already knows -- shared
  // by a brand-new Add Client pick (identity provided) and a Client No/Phone
  // lookup that came back empty (identity is just what was typed, the rest
  // blank). Record No. is refreshed from the DB rather than carried over --
  // this is always "starting fresh for a client with no order on file", so
  // whatever number was previously loaded/previewed is no longer the right
  // next number to show (same as Clear -- see clearForm below).
  function resetFormKeepingIdentity(overrides: { clientNo: string; clientName: string; phoneNo: string }) {
    claimSheet(overrides.clientNo.trim().toUpperCase() || null)
    savedSnapshotRef.current = null
    deliveryDateTouchedRef.current = false
    setLastAppliedButton(null)
    setState((prev) => {
      const next = blankSheetFor(overrides, prev)
      lastSnapshotRef.current = snapshotEditableState(next)
      return next
    })
    nextRecordNoQuery.refetch().then(({ data }) => {
      if (data != null) setState((prev) => ({ ...prev, recordNo: String(data) }))
    })
  }

  // Fired when Add Client's Save hands back a freshly-entered Client No/Name/
  // Phone (see add-client-modal.tsx). A brand-new client shouldn't inherit
  // whatever measurements/checkboxes/style choices were left over from
  // whoever the form was previously filled out for, so everything except
  // Book Date and the Record No. preview resets to blank along with it. Not
  // an existence check itself: pressing Enter on the Client No box, or the
  // quiet catch-up check in handleSave, is what actually verifies it. Not
  // pushed to Prev/Next history yet either -- there's nothing in the
  // database to navigate back to until they're actually saved (see
  // handleSave).
  function handleAddClient(client: { clientNo: string; clientName: string; phoneNo: string }) {
    searchMatchedClientNoRef.current = null
    setAsyncClientNoResult(null)
    resetFormKeepingIdentity(client)
  }

  // Fired when a row is picked from Add Client's "already on file" match
  // table (see add-client-modal.tsx) -- unlike handleAddClient, this is
  // already a confirmed existing client, so their full previous order gets
  // loaded immediately instead of waiting on an Enter press.
  function handleSelectExistingClient(client: ClientRow) {
    const normalized = client.clientNo.trim().toUpperCase()
    loadClientIntoForm(normalized, client)
    pushClientHistory(normalized)
  }

  const clientNoValidation: ClientNoValidation = (() => {
    const trimmed = state.clientNo.trim()
    if (!trimmed) return { status: "idle", message: "" }
    if (!CLIENT_NO_PATTERN.test(trimmed)) {
      return { status: "invalid_format", message: "Format must be a letter-number, e.g. A-1" }
    }
    if (isCheckingClientNo) return { status: "checking", message: "Checking…" }
    const normalized = trimmed.toUpperCase()
    if (asyncClientNoResult?.normalized === normalized) {
      return { status: asyncClientNoResult.status, message: asyncClientNoResult.message }
    }
    return { status: "idle", message: "Press Enter to check" }
  })()

  function flashStatus(message: string, kind: StatusKind = "info") {
    setState((prev) => ({ ...prev, statusMsg: message, statusKind: kind }))
  }

  // Fired by the status toast on auto-dismiss or a manual close click --
  // not called anywhere in the save/search flows themselves, which only
  // ever flash a new message rather than clear one. Stable, because the toast
  // restarts its timer whenever this changes (it would never close while typing).
  const dismissStatus = useCallback(() => {
    setState((prev) => (prev.statusKind === "idle" ? prev : { ...prev, statusMsg: "", statusKind: "idle" }))
  }, [])

  function updateField<K extends keyof ShalwarKameezFormState>(key: K, value: ShalwarKameezFormState[K]) {
    setState((prev) => ({ ...prev, [key]: value }))
  }

  // Book Date's own setter (rather than routing through updateField) so
  // Delivery Date can be recomputed in the same update, right up until the
  // tailor hand-edits Delivery Date for this order (see updateOrderField).
  function updateBookDate(value: string) {
    setState((prev) => {
      if (deliveryDateTouchedRef.current) return { ...prev, bookDate: value }
      const computed = computeDeliveryDate(value, pricingSettings)
      return { ...prev, bookDate: value, order: computed ? { ...prev.order, deliveryDate: computed } : prev.order }
    })
  }

  function updateMeasurement(key: keyof ShalwarKameezFormState["measurements"], value: string) {
    setState((prev) => ({ ...prev, measurements: { ...prev.measurements, [key]: value } }))
  }

  function toggleBasicCheck(key: BasicCheckKey) {
    setState((prev) => ({ ...prev, basicChecks: { ...prev.basicChecks, [key]: !prev.basicChecks[key] } }))
  }

  function toggleStyleFlag(key: StyleFlagKey) {
    setState((prev) => ({ ...prev, styleFlags: { ...prev.styleFlags, [key]: !prev.styleFlags[key] } }))
  }

  function setRadio(group: RadioGroupName, value: string) {
    setState((prev) => ({ ...prev, radios: { ...prev.radios, [group]: value } }))
  }

  function toggleButtonType(code: string) {
    setState((prev) => ({
      ...prev,
      buttonTypes: prev.buttonTypes.includes(code) ? prev.buttonTypes.filter((c) => c !== code) : [...prev.buttonTypes, code],
    }))
  }

  function updatePartDesign(index: number, field: "size1" | "size2" | "designNo", value: string) {
    setState((prev) => {
      const partDesigns = prev.partDesigns.slice()
      partDesigns[index] = { ...partDesigns[index], [field]: value }
      return { ...prev, partDesigns }
    })
  }

  function updateOrderField(key: keyof OrderAmounts, value: string) {
    if (key === "deliveryDate") deliveryDateTouchedRef.current = true
    setState((prev) => ({
      ...prev,
      order: { ...prev.order, [key]: value },
      ...(key === "advance" && prev.openedOrder && { openedOrder: { ...prev.openedOrder, advanceEdited: true } }),
    }))
  }

  // `message`/`kind` let callers other than the plain Clear button reuse
  // this same wipe-and-refresh (e.g. handleClientDeleted below saying *why*
  // the form just emptied out, instead of the generic "Cleared").
  function clearForm(message = "Cleared", kind: StatusKind = "info") {
    claimSheet(null)
    savedSnapshotRef.current = null
    deliveryDateTouchedRef.current = false
    setLastAppliedButton(null)
    const fresh = createInitialState()
    const computed = computeDeliveryDate(fresh.bookDate, pricingSettings)
    const next: ShalwarKameezFormState = {
      ...fresh,
      statusMsg: message,
      statusKind: kind,
      order: computed ? { ...fresh.order, deliveryDate: computed } : fresh.order,
    }
    lastSnapshotRef.current = snapshotEditableState(next)
    setState(next)
    setAsyncClientNoResult(null)
    searchMatchedClientNoRef.current = null
    nextRecordNoQuery.refetch().then(({ data }) => {
      if (data != null) setState((prev) => ({ ...prev, recordNo: String(data) }))
    })
  }

  // Fired when Add Client's delete confirmation actually removes a client
  // (see add-client-modal.tsx's confirmDelete). Always drops that client's
  // cached row/latest-order lookups -- a re-search moments later shouldn't
  // resolve from a 5-minute-stale cache that still thinks they exist (see
  // fetchClientRowCached/fetchLatestOrderCached above). Only wipes the
  // on-screen form if the client just deleted is the one currently loaded
  // into it -- deleting some other, unrelated client from the modal
  // shouldn't disturb whatever the tailor is mid-typing.
  function handleClientDeleted(clientNo: string) {
    const normalized = clientNo.trim().toUpperCase()
    queryClient.removeQueries({ queryKey: queryKeys.clientByNo(normalized) })
    queryClient.removeQueries({ queryKey: queryKeys.clientLatestOrder(normalized) })
    queryClient.removeQueries({ queryKey: queryKeys.clientOrdersOfClient(normalized) })
    if (state.clientNo.trim().toUpperCase() !== normalized) return
    clearForm("Client deleted — form cleared.", "info")
  }

  function getSaveError(): string | null {
    const clientError = clientDetailsError(state)
    if (clientError) return clientError
    if (!state.bookDate) return "Book Date is required."
    return null
  }

  // Resolves to the new Record No., or null if nothing was saved.
  // Save button. An opened old order asks first, since saving files a new one.
  function requestSave() {
    if (createOrderMutation.isPending) return
    if (!state.openedOrder) return void handleSave()
    const problem = getSaveError()
    if (problem) return flashStatus(problem, "error")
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
      flashStatus(problem, "error")
      return null
    }
    const normalizedClientNo = state.clientNo.trim().toUpperCase()
    // Existing Client No is not an error -- create_shalwar_kameez_order
    // upserts the client and files a new order under them (a returning
    // customer). If the debounce hasn't resolved yet (fast submit), do a
    // quiet catch-up check here without blocking the save -- cached, so this
    // costs nothing if handleSearchClientNo already checked the same Client
    // No moments ago.
    if (searchMatchedClientNoRef.current !== normalizedClientNo) {
      const client = await fetchClientRowCached(normalizedClientNo)
      searchMatchedClientNoRef.current = normalizedClientNo
      setAsyncClientNoResult(
        client
          ? { normalized: normalizedClientNo, status: "existing", message: `Existing client — ${client.clientName}.` }
          : { normalized: normalizedClientNo, status: "ok", message: "" }
      )
    }

    const styleFlagCodes = [
      ...(Object.keys(state.basicChecks) as BasicCheckKey[])
        .filter((key) => state.basicChecks[key])
        .map((key) => STYLE_FLAG_DB_CODES[key]),
      ...(Object.keys(state.styleFlags) as StyleFlagKey[])
        .filter((key) => state.styleFlags[key])
        .map((key) => STYLE_FLAG_DB_CODES[key]),
    ]

    // "No Jeb" always saves as design_no 9 (pockets/pocket9.jpg, the client's
    // designated "no pocket" design) regardless of what's in the Jaib row's
    // Design # box -- the checkbox is deliberately kept from touching that
    // field on screen, so this override only happens here at save time.
    const partDesigns: PartDesignInput[] = state.partDesigns
      .filter((row) => row.designNo.trim() || row.size1.trim() || row.size2.trim() || (row.key === "jaib" && state.styleFlags.noJeb))
      .map((row) => ({
        partType: PART_TYPE_DB_CODES[row.key],
        size1: toNullableString(row.size1),
        size2: toNullableString(row.size2),
        designNo: row.key === "jaib" && state.styleFlags.noJeb ? 9 : toNullableInt(row.designNo),
      }))

    const input: CreateShalwarKameezOrderInput = {
      clientNo: normalizedClientNo,
      clientName: state.clientName.trim(),
      phoneNo: state.phoneNo.trim(),
      orderType: "kameez_shalwar",
      quantity,
      bookDate: saveDates.bookDate,
      deliveryDate: saveDates.deliveryDate,
      tailoringAmount,
      clothAmount,
      shillingAmt,
      othersAmt,
      advanceAmt: advance - clearedAdvance,
      measurements: {
        lambai: toNullableNumber(state.measurements.lambai),
        chaati: toNullableNumber(state.measurements.chaati),
        bazu: toNullableNumber(state.measurements.bazu),
        teera: toNullableNumber(state.measurements.teera),
        collar: toNullableNumber(state.measurements.collarM),
        kamar: toNullableNumber(state.measurements.kamar),
        daman: toNullableNumber(state.measurements.daman),
        shalwarLambai: toNullableNumber(state.measurements.shalwarLambai),
        pancha: toNullableNumber(state.measurements.pancha),
      },
      note1: state.note.trim() || null,
      note2: null,
      pocketTypeCode: state.radios.pocket || null,
      bainGalaTypeCode: state.radios.bain || null,
      collarTypeCode: VALID_COLLAR_TYPE_CODES.includes(state.radios.collar) ? state.radios.collar : null,
      damanTypeCode: state.radios.daman || null,
      buttonTypeCodes: state.buttonTypes,
      bainSize: state.bainSize || null,
      collarSize: state.collarSize || null,
      extraNo1: toNullableNumber(state.extraNo1),
      extraNo2: toNullableNumber(state.extraNo2),
      styleFlagCodes,
      partDesigns,
    }

    flashStatus("Saving order…", "loading")
    try {
      const orderId = await createOrderMutation.mutateAsync(input)
      const asSaved = (prev: ShalwarKameezFormState): ShalwarKameezFormState => ({
        ...prev,
        recordNo: String(orderId),
        openedOrder: null,
        ...(prev.openedOrder && { bookDate: saveDates.bookDate, order: { ...prev.order, deliveryDate: saveDates.deliveryDate, ...(clearedAdvance > 0 && { advance: "" }) } }),
        statusMsg: `Order saved — Record ${orderId}`,
        statusKind: "success",
      })
      setState((prev) => {
        const next = asSaved(prev)
        lastSnapshotRef.current = snapshotEditableState(next)
        return next
      })
      savedSnapshotRef.current = snapshotEditableState(asSaved(state))
      claimSheet(normalizedClientNo)
      pushClientHistory(normalizedClientNo)
      return orderId
    } catch (error) {
      flashStatus(`Not saved. ${errorMessage(error)}`, "error")
      return null
    }
  }

  // Loads a single, unambiguous search result's identity into the form --
  // shared by name/phone search once resolved to exactly one client, and by
  // the multi-match picker's row click (see clientMatchPicker below).
  function applyResolvedClient(client: ClientRow) {
    savedSnapshotRef.current = null
    const normalized = client.clientNo.toUpperCase()
    const keepValues = sheetClientNoRef.current === normalized
    claimSheet(normalized)
    if (!keepValues) {
      deliveryDateTouchedRef.current = false
      setLastAppliedButton(null)
    }
    queryClient.setQueryData(queryKeys.clientByNo(normalized), [client])
    searchMatchedClientNoRef.current = normalized
    setAsyncClientNoResult({ normalized, status: "ok", message: "" })
    setState((prev) => {
      const next: ShalwarKameezFormState = {
        ...(keepValues ? prev : blankSheetFor(client, prev)),
        clientNo: client.clientNo,
        clientName: client.clientName,
        phoneNo: client.phoneNo,
        lastOrderDate: "",
        statusMsg: "Client found.",
        statusKind: "success",
      }
      lastSnapshotRef.current = snapshotEditableState(next)
      return next
    })
    pushClientHistory(normalized)
  }

  // Phone search additionally loads the resolved client's latest order (name
  // search does not -- see handleSearchClientName/handleSearchPhone below),
  // so this is kept as its own step, run once a search resolves to exactly
  // one client, whether directly or via the multi-match picker.
  async function loadLatestOrderForResolvedClient(client: ClientRow) {
    const seq = loadSeqRef.current
    const latest = await fetchLatestOrderCached(client.clientNo)
    if (latest && seq === loadSeqRef.current) {
      applyLatestOrder(latest)
      flashStatus("Client found — loaded previous order.", "success")
    }
  }

  // Fired when a row is picked from the multi-match picker (see
  // client-match-picker-modal.tsx) -- opened by handleSearchClientName/
  // handleSearchPhone below when their search comes back with more than one
  // client, now that neither Client Name (always a substring match) nor
  // Phone No (no longer unique -- see
  // 20260727000000_drop_clients_phone_no_unique.sql) is guaranteed to
  // resolve to a single client on its own.
  async function handleSelectClientMatch(client: ClientRow) {
    const kind = clientMatchPicker?.kind
    setClientMatchPicker(null)
    applyResolvedClient(client)
    if (kind === "phone") {
      try {
        await loadLatestOrderForResolvedClient(client)
      } catch (error) {
        flashStatus(errorMessage(error), "error")
      }
    }
  }

  function closeClientMatchPicker() {
    setClientMatchPicker(null)
  }

  async function handleSearchClientName() {
    if (!state.clientName.trim()) {
      flashStatus("Enter a Client Name to search.", "error")
      return
    }
    flashStatus("Searching by client name…", "loading")
    try {
      const results = await searchClients({ clientName: state.clientName.trim() })
      if (results.length === 0) {
        flashStatus("No matching client found.", "error")
        return
      }
      if (results.length > 1) {
        flashStatus(`${results.length} matches — pick one.`, "info")
        setClientMatchPicker({ kind: "name", matches: results })
        return
      }
      applyResolvedClient(results[0])
    } catch (error) {
      flashStatus(errorMessage(error), "error")
    }
  }

  async function handleSearchPhone() {
    const trimmedPhone = state.phoneNo.trim()
    if (!trimmedPhone) {
      flashStatus("Enter a Phone No to search.", "error")
      return
    }
    flashStatus("Searching by phone no…", "loading")
    try {
      const results = await searchClients({ phoneNo: trimmedPhone })
      if (results.length === 0) {
        flashStatus("No matching client found.", "error")
        resetFormKeepingIdentity({ clientNo: "", clientName: "", phoneNo: trimmedPhone })
        return
      }
      if (results.length > 1) {
        flashStatus(`${results.length} matches — pick one.`, "info")
        setClientMatchPicker({ kind: "phone", matches: results })
        return
      }
      const client = results[0]
      applyResolvedClient(client)
      await loadLatestOrderForResolvedClient(client)
    } catch (error) {
      flashStatus(errorMessage(error), "error")
    }
  }

  // True once the form differs from what was last loaded/saved/cleared --
  // handlePrev/handleNext use this to decide whether to warn before
  // discarding in-progress edits.
  function hasUnsavedChanges(): boolean {
    return snapshotEditableState(state) !== lastSnapshotRef.current
  }

  function goToHistoryIndex(index: number) {
    const clientNo = clientHistory.entries[index]
    if (!clientNo) return
    setClientHistory((prev) => ({ ...prev, index }))
    loadClientIntoForm(clientNo)
  }

  // Step Prev/Next through clients searched/loaded this session, like
  // browser back/forward -- not every client in the database. Warns first
  // if the currently-displayed order has unsaved edits (see
  // confirmDiscardAndNavigate/cancelNavigation, rendered as a confirm dialog
  // by shalwar-kameez-form.tsx).
  function handlePrev() {
    if (!canGoPrev) return
    if (hasUnsavedChanges()) {
      setPendingNav("prev")
      return
    }
    goToHistoryIndex(clientHistory.index - 1)
  }

  function handleNext() {
    if (!canGoNext) return
    if (hasUnsavedChanges()) {
      setPendingNav("next")
      return
    }
    goToHistoryIndex(clientHistory.index + 1)
  }

  function confirmDiscardAndNavigate() {
    if (pendingNav === "prev") goToHistoryIndex(clientHistory.index - 1)
    if (pendingNav === "next") goToHistoryIndex(clientHistory.index + 1)
    setPendingNav(null)
  }

  function cancelNavigation() {
    setPendingNav(null)
  }

  // Opens the confirmation preview -- see receiptHtml/confirmPrintReceipt
  // below, which do the actual building and printing once confirmed.
  function handlePrintReceipt() {
    const problem = clientDetailsError(state)
    if (problem) return flashStatus(problem, "error")
    setReceiptPreviewOpen(true)
  }
  function closeReceiptPreview() {
    setReceiptPreviewOpen(false)
  }
  function confirmPrintReceipt() {
    printReceiptHtml(receiptHtml).catch((error) => flashStatus(`Not printed. ${errorMessage(error)}`, "error"))
    setReceiptPreviewOpen(false)
  }
  // History step: shows a past order on the sheet exactly as it was saved,
  // dates and amounts included.
  async function handleOpenOrder(entry: HistoryOrder, latestBookDate: string) {
    if (entry.kind !== "kameez_shalwar") return
    const { order, summary } = entry
    const clientNo = state.clientNo.trim().toUpperCase()
    let buttonPrice: number
    try {
      const prices = await queryClient.ensureQueryData({ queryKey: queryKeys.buttonPrices, queryFn: fetchButtonTypePrices })
      buttonPrice = sumButtonPrices(order.buttonTypeCodes, prices)
    } catch (error) {
      return flashStatus(errorMessage(error), "error")
    }

    const withOrder = (prev: ShalwarKameezFormState): ShalwarKameezFormState => ({
      ...prev,
      clientNo,
      clientName: order.clientName,
      phoneNo: order.phoneNo,
      bookDate: summary.bookDate,
      lastOrderDate: latestBookDate,
      recordNo: String(order.recordNo),
      ...valuesFromOrder(order),
      order: {
        quantity: String(summary.quantity),
        deliveryDate: summary.deliveryDate,
        clothAmount: String(summary.clothAmount),
        shillingAmt: String(summary.shillingAmt),
        othersAmt: String(summary.othersAmt),
        advance: String(summary.advanceAmt),
      },
      savedTailoring: { amount: summary.tailoringAmount, quantity: summary.quantity },
      openedOrder: { recordNo: order.recordNo, bookDate: summary.bookDate, deliveryDate: summary.deliveryDate, advanceEdited: false },
      // No toast: it would cover the History strip, which already names the order.
      statusMsg: "",
    })

    claimSheet(clientNo)
    searchMatchedClientNoRef.current = clientNo
    deliveryDateTouchedRef.current = true
    // The stored Others Amt already includes the button types' prices.
    setLastAppliedButton({ code: order.buttonTypeCodes.join(), price: buttonPrice })
    setState((prev) => {
      const next = withOrder(prev)
      lastSnapshotRef.current = snapshotEditableState(next)
      return next
    })
    savedSnapshotRef.current = snapshotEditableState(withOrder(state))
    setAsyncClientNoResult({ normalized: clientNo, status: "existing", message: `Existing client — ${order.clientName}.` })
    pushClientHistory(clientNo)
  }

  function handleDelete() {
    flashStatus("Delete isn't connected yet.")
  }
  function handleSearchRecord() {
    flashStatus("Searching by record no isn't connected yet.")
  }
  function handleExit() {
    router.push("/tailor/categories")
  }

  function mapRadioOptions(options: RadioOptionDefinition[], group: RadioGroupName) {
    return options.map((option) => ({
      value: option.value,
      label: option.label,
      checked: state.radios[group] === option.value,
      onChange: () => setRadio(group, option.value),
    }))
  }

  // Suit Qty defaults to 1 when blank/invalid, same as the quantity actually
  // saved on the order (see handleSave above) -- kept as one shared value so
  // the live Tailoring Amt preview always matches what gets saved.
  const quantity = Math.trunc(toAmount(state.order.quantity)) || 1
  // Delivery Date defaults to Book Date when left blank -- neither field is a
  // hard-required field on save anymore, but the orders.delivery_date column
  // itself is NOT NULL, so a save with no delivery date typed still needs
  // some date to go in. Book Date is always populated (defaults to today),
  // so it's the sensible fallback.
  const deliveryDate = state.order.deliveryDate.trim() || state.bookDate
  // Tailoring Amt = settings' base amount * Suit Qty -- read-only on the
  // order form (see order-summary-panel.tsx), computed fresh every render
  // rather than mirrored into state. The selected Button Type's price lives
  // in Others Amt instead (see the render-time adjustment above). Shilling
  // Amt is a plain tailor-entered field.
  // A past order opened from History keeps the amount it was saved with until
  // its quantity is changed.
  const tailoringAmount =
    state.savedTailoring?.quantity === quantity
      ? state.savedTailoring.amount
      : pricingSettings
        ? quantity * pricingSettings.baseTailoringAmount
        : 0
  // A typed value (even 0) wins; a blank box falls back to the default
  // configured on the Settings page. Same values feed save, totals and print.
  const defaultAmounts = {
    clothAmount: pricingSettings?.defaultClothAmount ?? 0,
    shillingAmt: pricingSettings?.defaultShillingAmount ?? 0,
    othersAmt: pricingSettings?.defaultOthersAmount ?? 0,
  }
  const clothAmount = amountOrDefault(state.order.clothAmount, defaultAmounts.clothAmount)
  const shillingAmt = amountOrDefault(state.order.shillingAmt, defaultAmounts.shillingAmt)
  const othersAmt = amountOrDefault(state.order.othersAmt, defaultAmounts.othersAmt)
  const advance = toAmount(state.order.advance)
  const total = tailoringAmount + clothAmount + shillingAmt + othersAmt
  const balance = total - advance
  const saveDates = datesForSave(state.openedOrder, { bookDate: state.bookDate, deliveryDate }, pricingSettings?.deliveryTurnaroundDays ?? null)
  // An opened old order's advance was paid for that order, so the new one starts without it.
  const clearedAdvance = state.openedOrder && !state.openedOrder.advanceEdited ? advance : 0
  const newOrder: NewOrderDetails | null = state.openedOrder && {
    ...saveDates,
    recordNo: nextRecordNoQuery.isFetching ? null : (nextRecordNoQuery.data ?? null),
    openedRecordNo: state.openedOrder.recordNo,
    total,
    advance: advance - clearedAdvance,
    clearedAdvance,
    balance: balance + clearedAdvance,
  }

  // Old measurements belong to one client: hidden as soon as the Client No. differs.
  const sheetClientNo = state.clientNo.trim().toUpperCase()
  const previousMeasurements =
    state.previousOrder?.clientNo === sheetClientNo
      ? comparePrevious(state.previousOrder.order, state.previousOrder.bookDate, state)
      : null
  const measurementHistory: MeasurementHistory = {
    clientNo: sheetClientNo,
    garmentType: "kameez_shalwar",
    openRecordNo: previousMeasurements?.recordNo ?? null,
    onPick: (entry) => {
      if (entry.kind !== "kameez_shalwar") return
      const previousOrder = { clientNo: sheetClientNo, order: entry.order, bookDate: entry.summary.bookDate }
      setState((prev) => ({ ...prev, previousOrder }))
    },
    changedNames: (entry, older) =>
      entry.kind !== "kameez_shalwar" || older.kind !== "kameez_shalwar"
        ? []
        : changedMeasurementNames(comparePrevious(entry.order, entry.summary.bookDate, valuesFromOrder(older.order))),
  }

  const measurementRows = MEASUREMENTS.map((measurement) => ({
    key: measurement.key,
    ur: measurement.ur,
    value: state.measurements[measurement.key],
    onChange: (value: string) => updateMeasurement(measurement.key, value),
  }))

  // Large Buttons sits in the client-strip identity grid; Shalwar Zip sits as a
  // trailing checkbox on the Daman radio row — each rendered on its own.
  const allBasicCheckItems = BASIC_CHECKS.map((check) => ({
    key: check.key,
    label: check.label,
    checked: state.basicChecks[check.key],
    onChange: () => toggleBasicCheck(check.key),
  }))

  const largeButtonsItem = allBasicCheckItems.find((item) => item.key === "isLargeButtons")!
  const shalwarZipItem = allBasicCheckItems.find((item) => item.key === "shalwarZip")!

  const styleFlagItems = STYLE_FLAGS.map((flag) => ({
    key: flag.key,
    label: flag.label,
    checked: state.styleFlags[flag.key],
    onChange: () => toggleStyleFlag(flag.key),
  }))

  // Rendered inside the Button Patti design picker modal, not the main Style
  // Options panel — kept out of STYLE_FLAGS/styleFlagItems above.
  const fiveButtonsItem = {
    key: FIVE_BUTTONS_CHECK.key,
    label: FIVE_BUTTONS_CHECK.label,
    checked: state.styleFlags.fiveBtn,
    onChange: () => toggleStyleFlag("fiveBtn"),
  }

  const pocketOptions = mapRadioOptions(POCKET_OPTIONS, "pocket")
  const bainOptions = mapRadioOptions(BAIN_GALA_OPTIONS, "bain")
  const collarOptions = mapRadioOptions(COLLAR_OPTIONS, "collar")
  const damanOptions = mapRadioOptions(DAMAN_OPTIONS, "daman")
  const buttonOptions = withRetiredChoice(BUTTON_TYPE_OPTIONS, RETIRED_BUTTON_TYPE_OPTIONS, state.buttonTypes).map((option) => ({
    ...option,
    checked: state.buttonTypes.includes(option.value),
    onChange: () => toggleButtonType(option.value),
  }))

  // Rebuilt fresh every render from the same live values the Order Summary
  // panel shows -- not a snapshot taken at print time, so the preview dialog
  // (and the eventual print) always reflects whatever's currently on screen,
  // same as the rest of this form.
  // After a save (`savedRecordNo` given) it shows the dates and advance saved.
  const buildReceipt = (savedRecordNo?: string): ReceiptData => ({
    recordNo: savedRecordNo ?? state.recordNo,
    clientNo: state.clientNo,
    clientName: state.clientName,
    bookDate: formatDueDate(savedRecordNo ? saveDates.bookDate : state.bookDate),
    quantity: String(quantity),
    deliveryDate: formatDueDate(savedRecordNo ? saveDates.deliveryDate : deliveryDate),
    tailoringAmount: `Rs ${tailoringAmount.toFixed(2)}`,
    clothAmount: `Rs ${clothAmount.toFixed(2)}`,
    shillingAmt: `Rs ${shillingAmt.toFixed(2)}`,
    othersAmt: `Rs ${othersAmt.toFixed(2)}`,
    total: `Rs ${total.toFixed(2)}`,
    advance: `Rs ${(savedRecordNo ? advance - clearedAdvance : advance).toFixed(2)}`,
    balance: `Rs ${(savedRecordNo ? balance + clearedAdvance : balance).toFixed(2)}`,
  })
  const receiptHtml = buildReceiptHtml(buildReceipt())

  // After a save (`savedRecordNo` given), print the dates it was saved under.
  const buildSheet = (savedRecordNo?: string) =>
    buildShalwarKameezSheetHtml(state, {
      recordNo: savedRecordNo ?? state.recordNo,
      clientNo: state.clientNo,
      clientName: state.clientName,
      bookDate: formatDueDate(savedRecordNo ? saveDates.bookDate : state.bookDate),
      deliveryDate: formatDueDate(savedRecordNo ? saveDates.deliveryDate : deliveryDate),
      quantity: String(quantity),
    })

  // Print button: asks what to print, and to save too unless this exact order is already saved.
  const printFlow = usePrintWithSave({
    isAlreadySaved: () => savedSnapshotRef.current === snapshotEditableState(state),
    isSaving: createOrderMutation.isPending,
    getClientError: () => clientDetailsError(state),
    getSaveError,
    save: handleSave,
    onAsk: () => {
      if (state.openedOrder) void nextRecordNoQuery.refetch()
    },
    buildSheet,
    buildReceipt,
    flash: flashStatus,
  })

  return {
    state,
    clientNoValidation,
    updateField,
    updateBookDate,
    updateOrderField,
    updatePartDesign,
    clearForm,
    hasUnsavedChanges,
    requestSave,
    newOrder,
    saveAsNewOpen,
    cancelSaveAsNew: () => setSaveAsNewOpen(false),
    confirmSaveAsNew,
    dismissStatus,
    handleClientDeleted,
    handleSearchClientName,
    handleSearchPhone,
    handleSearchRecord,
    handleSearchClientNo,
    handleAddClient,
    handleSelectExistingClient,
    clientMatchPicker,
    handleSelectClientMatch,
    closeClientMatchPicker,
    handlePrev,
    handleNext,
    canGoPrev,
    canGoNext,
    pendingNav,
    confirmDiscardAndNavigate,
    cancelNavigation,
    printFlow,
    measurementHistory,
    previousMeasurements,
    closePreviousMeasurements: () => setState((prev) => ({ ...prev, previousOrder: null })),
    orderHistory: { onOpen: handleOpenOrder, hasUnsavedChanges },
    defaultAmounts,
    handlePrintReceipt,
    receiptPreviewOpen,
    receiptHtml,
    closeReceiptPreview,
    confirmPrintReceipt,
    handleDelete,
    handleExit,
    measurementRows,
    largeButtonsItem,
    shalwarZipItem,
    fiveButtonsItem,
    styleFlagItems,
    pocketOptions,
    bainOptions,
    collarOptions,
    damanOptions,
    buttonOptions,
    tailoringAmount,
    total,
    balance,
  }
}
