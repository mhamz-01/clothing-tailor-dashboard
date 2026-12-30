"use client"

import { ChevronDown, ChevronLeft, ChevronRight, History, X } from "lucide-react"
import { useState, type KeyboardEvent } from "react"
import { ClientOrdersBoundary } from "@/components/tailor-shared/client-orders-boundary"
import { DiscardConfirmDialog } from "@/components/tailor-shared/discard-confirm-dialog"
import { useClientOrders, usePrefetchClientOrders } from "@/hooks/garment-order/use-client-orders"
import { CLIENT_NO_PATTERN } from "@/lib/constants/tailor-form"
import { cn } from "@/lib/utils"
import { formatDueDate } from "@/lib/utils/date"
import type { ClientOrderSummary } from "@/types/garment-order"
import type { HistoryOrder, MeasurementHistory, OrderHistoryActions } from "@/types/order-history"

const MAX_NAMES = 3

// The title bar's own lettering and tones, so the controls read as part of it.
const barText = "text-[12px] font-bold tracking-[0.06em] uppercase"
// Buttons don't inherit letter case or spacing, so they carry the lettering themselves.
const barButton =
  `${barText} cursor-pointer text-tl-on-bar transition-colors outline-none hover:bg-tl-main hover:text-white focus-visible:bg-tl-main focus-visible:text-white`

interface OrderHistoryNavigatorProps {
  history: MeasurementHistory
  // Record on the sheet now; null = none, so Previous starts at the newest order.
  recordNo: number | null
  actions: OrderHistoryActions
}

function StepButton({ direction, target, onStep }: { direction: "previous" | "forward"; target?: HistoryOrder; onStep?: (order: HistoryOrder) => void }) {
  const isPrevious = direction === "previous"
  return (
    <button
      type="button"
      tabIndex={-1}
      // Not `disabled`: that would drop focus at either end and stop the arrow keys.
      aria-disabled={!target}
      title={
        target
          ? `${isPrevious ? "Older" : "Newer"} order: ${formatDueDate(target.summary.bookDate)}`
          : `No ${isPrevious ? "older" : "newer"} order`
      }
      onClick={() => target && onStep?.(target)}
      className={cn(
        barText,
        "flex h-full w-[112px] shrink-0 items-center justify-center gap-1.5 rounded-[4px] border transition-colors outline-none",
        // Gold, unlike anything else in the bar: these are the two buttons used over and over.
        target
          ? "cursor-pointer border-tl-accent bg-tl-accent text-tl-accent-ink hover:border-tl-accent-hover hover:bg-tl-accent-hover focus-visible:border-white focus-visible:bg-tl-accent-hover active:bg-tl-accent"
          : "cursor-default border-tl-bar-line text-tl-on-bar/45"
      )}
    >
      {isPrevious && <ChevronLeft className="size-4" />}
      {isPrevious ? "Previous" : "Forward"}
      {!isPrevious && <ChevronRight className="size-4" />}
    </button>
  )
}

function DetailsButton({ open = false, onClick }: { open?: boolean; onClick?: () => void }) {
  return (
    <button
      type="button"
      tabIndex={-1}
      disabled={!onClick}
      aria-expanded={open}
      title="List this client's past orders with quantity and amounts"
      onClick={onClick}
      className={cn(
        barButton,
        "flex h-full items-center gap-1 rounded-[4px] border border-tl-bar-line bg-tl-bar-raised px-2.5 disabled:pointer-events-none disabled:text-tl-on-bar/40",
        open && "border-tl-on-bar bg-tl-main text-white"
      )}
    >
      Details
      <ChevronDown className={cn("size-4 transition-transform duration-200 motion-reduce:transition-none", open && "rotate-180")} />
    </button>
  )
}

// The same controls, inactive, so nothing changes size when the orders arrive.
function LoadingControls() {
  return (
    <div role="status" aria-label="Loading past orders" className="flex h-full items-center gap-2">
      <StepButton direction="previous" />
      <StepButton direction="forward" />
      <DetailsButton />
    </div>
  )
}

function formatAmount(value: number): string {
  return value.toLocaleString("en-US", { maximumFractionDigits: 2 })
}

interface Column {
  label: string
  align?: "right"
  bold?: boolean
  value: (order: ClientOrderSummary) => string | number
}

const COLUMNS: Column[] = [
  { label: "Book Date", bold: true, value: (o) => formatDueDate(o.bookDate) },
  { label: "Record", value: (o) => o.orderId },
  { label: "Delivery", value: (o) => formatDueDate(o.deliveryDate) },
  { label: "Qty", align: "right", bold: true, value: (o) => o.quantity },
  { label: "Tailoring", align: "right", value: (o) => formatAmount(o.tailoringAmount) },
  { label: "Cloth", align: "right", value: (o) => formatAmount(o.clothAmount) },
  { label: "Shilling", align: "right", value: (o) => formatAmount(o.shillingAmt) },
  { label: "Others", align: "right", value: (o) => formatAmount(o.othersAmt) },
  { label: "Total", align: "right", bold: true, value: (o) => formatAmount(o.totalAmt) },
  { label: "Advance", align: "right", value: (o) => formatAmount(o.advanceAmt) },
  { label: "Balance", align: "right", bold: true, value: (o) => formatAmount(o.balanceAmt) },
]

const cell = "h-8 px-2.5"

function Differences({ names }: { names: string[] }) {
  if (names.length === 0) return <span className="text-tl-soft">Same</span>
  return (
    <span className="flex items-center gap-1.5 text-tl-warn" title={names.join("، ")}>
      <b className="font-[family-name:var(--font-naskh)] text-[15px] leading-none" dir="rtl">
        {names.slice(0, MAX_NAMES).join("، ")}
      </b>
      {names.length > MAX_NAMES && <b>+{names.length - MAX_NAMES}</b>}
    </span>
  )
}

interface OrderDetailsProps {
  orders: HistoryOrder[]
  recordNo: number | null
  changedNames: MeasurementHistory["changedNames"]
  onPick: (order: HistoryOrder) => void
}

// Drop list under the strip: every past order with its amounts. The order on the
// sheet is marked; clicking another one shows it.
function OrderDetails({ orders, recordNo, changedNames, onPick }: OrderDetailsProps) {
  return (
    <div
      tabIndex={-1}
      className="absolute top-full right-0 mt-2 max-h-[300px] w-max origin-top-right animate-in overflow-y-auto rounded-[5px] border border-tl-line bg-tl-field shadow-[0_8px_24px_rgba(6,46,47,0.28)] outline-none duration-200 ease-out fade-in-0 slide-in-from-top-2 motion-reduce:animate-none"
    >
      <table className="text-[14px] font-medium tracking-normal text-tl-ink normal-case tabular-nums">
        <thead className="sticky top-0 bg-tl-tint text-tl-soft">
          <tr>
            {COLUMNS.map(({ label, align }) => (
              <th key={label} className={cn(cell, "font-semibold", align === "right" ? "text-right" : "text-left")}>
                {label}
              </th>
            ))}
            <th className={cn(cell, "text-left font-semibold")}>Sizes vs latest</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((entry, index) => {
            const { orderId, balanceAmt } = entry.summary
            const isCurrent = orderId === recordNo
            return (
              <tr
                key={orderId}
                tabIndex={0}
                aria-current={isCurrent}
                title={`Show Record ${orderId} on the sheet`}
                onClick={() => onPick(entry)}
                onKeyDown={(e) => e.key === "Enter" && onPick(entry)}
                className={cn(
                  "cursor-pointer border-t border-tl-rule outline-none hover:bg-tl-tint focus-visible:bg-tl-tint",
                  isCurrent && "bg-tl-warn-soft"
                )}
              >
                {COLUMNS.map(({ label, align, bold, value }) => (
                  <td
                    key={label}
                    className={cn(
                      cell,
                      align === "right" && "text-right",
                      bold && "font-bold",
                      label === "Balance" && balanceAmt > 0 && "text-tl-danger"
                    )}
                  >
                    {value(entry.summary)}
                  </td>
                ))}
                <td className={cell}>
                  {index === 0 ? (
                    <span className="font-bold text-tl-ok">Latest</span>
                  ) : (
                    <Differences names={changedNames(entry, orders[0])} />
                  )}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function Navigator({ history, recordNo, actions, open }: OrderHistoryNavigatorProps & { open: boolean }) {
  // Newest first.
  const orders = useClientOrders(history.clientNo, history.garmentType)
  // Order waiting for the "unsaved data will be lost" answer.
  const [pending, setPending] = useState<HistoryOrder | null>(null)
  const [detailsOpen, setDetailsOpen] = useState(false)

  if (orders.length === 0) return <span className="px-2.5 text-tl-on-bar">No previous orders on this sheet</span>

  // By Record No. rather than list position, so stepping also works from a new
  // sheet or from a record older than the ones listed.
  const older = recordNo === null ? orders[0] : orders.find((o) => o.summary.orderId < recordNo)
  const newer = recordNo === null ? undefined : orders.filter((o) => o.summary.orderId > recordNo).at(-1)

  const show = (order: HistoryOrder) => actions.onOpen(order, orders[0].summary.bookDate)
  function step(order: HistoryOrder) {
    if (actions.hasUnsavedChanges()) setPending(order)
    else show(order)
  }
  function pick(order: HistoryOrder) {
    setDetailsOpen(false)
    step(order)
  }
  function handleKeyDown(e: KeyboardEvent) {
    if (e.key === "Escape") return setDetailsOpen(false)
    const target = e.key === "ArrowLeft" ? older : e.key === "ArrowRight" ? newer : undefined
    if (!target) return
    e.preventDefault()
    step(target)
  }

  return (
    <>
      <div
        role="group"
        aria-label="Past orders"
        onKeyDown={handleKeyDown}
        onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setDetailsOpen(false)}
        className="relative flex h-full items-center gap-2"
      >
        <StepButton direction="previous" target={older} onStep={step} />
        <StepButton direction="forward" target={newer} onStep={step} />
        <DetailsButton open={detailsOpen} onClick={() => setDetailsOpen(!detailsOpen)} />
        {open && detailsOpen && <OrderDetails orders={orders} recordNo={recordNo} changedNames={history.changedNames} onPick={pick} />}
      </div>
      <DiscardConfirmDialog
        prompt={pending && { action: "open", unsaved: true }}
        onCancel={() => setPending(null)}
        onConfirm={() => {
          if (pending) show(pending)
          setPending(null)
        }}
      />
    </>
  )
}

// History button in the sheet's title bar, beside the Record No. it steps through.
// The button stays put and toggles; its controls slide out to its left, over empty
// title bar, so nothing else moves. They step the whole sheet through the client's
// past orders (after a warning if the sheet holds unsaved data), and Details lists
// those orders with their amounts. Closes by itself when the client changes.
export function OrderHistoryNavigator(props: OrderHistoryNavigatorProps) {
  const { clientNo, garmentType } = props.history
  // Kept after closing, so the controls can slide back in; dropped for another client.
  const [view, setView] = useState({ clientNo: "", open: false })
  const prefetch = usePrefetchClientOrders()
  const canOpen = CLIENT_NO_PATTERN.test(clientNo)
  const isMounted = canOpen && view.clientNo === clientNo
  const isOpen = isMounted && view.open
  const Icon = isOpen ? X : History

  return (
    <div className="flex items-center gap-2">
      {isMounted && (
        <div
          inert={!isOpen}
          className={cn(
            barText,
            // The shared load-error text is dark red; lighten it for the dark bar.
            "flex h-7 items-center whitespace-nowrap [&_[role=alert]]:text-[12px] [&_[role=alert]]:text-[#FFC9C2] transition-[opacity,translate] duration-200 ease-out motion-reduce:transition-none starting:translate-x-6 starting:opacity-0",
            !isOpen && "translate-x-6 opacity-0 duration-150 ease-in"
          )}
        >
          <ClientOrdersBoundary key={`${clientNo}/${garmentType}`} fallback={<LoadingControls />}>
            <Navigator {...props} open={isOpen} />
          </ClientOrdersBoundary>
        </div>
      )}
      <button
        type="button"
        // Out of the Tab order, so tabbing still starts at the client fields.
        tabIndex={-1}
        disabled={!canOpen}
        aria-expanded={isOpen}
        onPointerEnter={() => prefetch(clientNo, garmentType)}
        onClick={() => setView({ clientNo, open: !isOpen })}
        title={!canOpen ? "Load a client to see their past orders" : isOpen ? "Close history (the sheet stays as it is)" : "See this client's past orders"}
        className={cn(
          barButton,
          // z-10: the controls slide out from behind it.
          "relative z-10 flex h-7 items-center gap-1.5 rounded-[4px] border border-tl-bar-line bg-tl-bar-raised px-2.5 disabled:pointer-events-none disabled:border-tl-bar-line disabled:bg-transparent disabled:text-tl-on-bar/50",
          isOpen && "border-tl-on-bar bg-tl-main text-white"
        )}
      >
        <Icon className="size-3.5" />
        History
      </button>
    </div>
  )
}
