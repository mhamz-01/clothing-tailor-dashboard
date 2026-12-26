"use client"

import { History } from "lucide-react"
import { useState } from "react"
import { ClientOrdersBoundary } from "@/components/tailor-shared/client-orders-boundary"
import { useClientOrders, usePrefetchClientOrders } from "@/hooks/garment-order/use-client-orders"
import { CLIENT_NO_PATTERN } from "@/lib/constants/tailor-form"
import { CLIENT_ORDERS_LIMIT } from "@/lib/queries/client-order-history"
import { cn } from "@/lib/utils"
import { formatDueDate } from "@/lib/utils/date"
import type { MeasurementHistory } from "@/types/order-history"

const MAX_NAMES = 3

function ChangedNames({ names }: { names: string[] }) {
  if (names.length === 0) return <span className="text-[12px] font-medium text-[#565D70]">No change</span>
  const hidden = names.length - MAX_NAMES
  return (
    <span className="flex items-baseline justify-end gap-1.5">
      {hidden > 0 && <span className="text-[12px] font-bold text-[#8A5A0B]">+{hidden}</span>}
      <span className="font-[family-name:var(--font-naskh)] text-[15px] font-bold text-[#8A5A0B]" dir="rtl">
        {names.slice(0, MAX_NAMES).join("، ")}
      </span>
    </span>
  )
}

function HistoryList({ history, onPicked }: { history: MeasurementHistory; onPicked: () => void }) {
  const orders = useClientOrders(history.clientNo, history.garmentType)
  if (orders.length === 0) return <p className="px-3 py-2 text-[13px] font-medium text-[#444C60]">No previous measurements.</p>

  return (
    <ul>
      {orders.map((entry, index) => {
        const { orderId, bookDate } = entry.summary
        const older = orders[index + 1]
        return (
          <li key={orderId} className="border-t border-[#E9E4D8] first:border-t-0">
            <button
              type="button"
              aria-current={orderId === history.openRecordNo}
              title={`Show the measurements of Record ${orderId}`}
              onClick={() => {
                history.onPick(entry)
                onPicked()
              }}
              className={cn(
                "flex h-9 w-full cursor-pointer items-center gap-3 px-2.5 text-left whitespace-nowrap text-[#1B2233] outline-none hover:bg-[#E3E8F3] focus-visible:bg-[#E3E8F3]",
                orderId === history.openRecordNo && "bg-[#F1EEE6]"
              )}
            >
              <span className="text-[14px] font-bold tabular-nums">{formatDueDate(bookDate)}</span>
              <span className="text-[12px] font-medium text-[#565D70]">Record {orderId}</span>
              <span className="ml-auto pl-2">
                {older ? (
                  <ChangedNames names={history.changedNames(entry, older)} />
                ) : (
                  orders.length < CLIENT_ORDERS_LIMIT && <span className="text-[12px] font-medium text-[#565D70]">First order</span>
                )}
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}

// Small icon in the measurements panel heading. Lists the client's past orders by
// date with the measurements that changed on each; picking one shows its old
// measurements beside the live ones. Never changes the sheet itself.
export function MeasurementHistoryButton({ history }: { history: MeasurementHistory }) {
  const [open, setOpen] = useState(false)
  const prefetch = usePrefetchClientOrders()
  const canOpen = CLIENT_NO_PATTERN.test(history.clientNo)
  const isOpen = open && canOpen

  return (
    <div
      className="relative flex"
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}
      onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
    >
      <button
        type="button"
        // Out of the Tab order, so tabbing still goes straight to the measurements.
        tabIndex={-1}
        disabled={!canOpen}
        onPointerEnter={() => canOpen && prefetch(history.clientNo, history.garmentType)}
        onClick={() => setOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-label="Measurement history"
        title={canOpen ? "See old measurements" : "Load a client to see old measurements"}
        className={cn(
          "-my-1 flex size-6 cursor-pointer items-center justify-center rounded text-[#1F2A44] hover:bg-[#E3E8F3] disabled:cursor-default disabled:opacity-35 disabled:hover:bg-transparent",
          isOpen && "bg-[#E3E8F3]"
        )}
      >
        <History className="size-4" />
      </button>

      {isOpen && (
        <div
          tabIndex={-1}
          className="absolute top-full left-0 z-30 mt-1.5 max-h-[300px] w-max min-w-[290px] origin-top-left animate-in overflow-y-auto rounded-[5px] border border-[#6A6F7E] bg-white shadow-[0_8px_24px_rgba(15,22,38,0.28)] outline-none duration-200 ease-out fade-in-0 slide-in-from-top-2 motion-reduce:animate-none"
        >
          <ClientOrdersBoundary
            key={history.clientNo}
            fallback={
              <div role="status" aria-label="Loading measurements" className="flex flex-col gap-3 p-2.5">
                <div className="sk h-3.5 w-3/4" />
                <div className="sk h-3.5 w-3/4" />
                <div className="sk h-3.5 w-3/4" />
              </div>
            }
          >
            <HistoryList history={history} onPicked={() => setOpen(false)} />
          </ClientOrdersBoundary>
        </div>
      )}
    </div>
  )
}
