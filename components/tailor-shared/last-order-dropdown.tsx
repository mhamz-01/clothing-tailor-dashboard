"use client"

import { QueryErrorResetBoundary } from "@tanstack/react-query"
import { ChevronDown } from "lucide-react"
import { Component, Suspense, useState, type ReactNode } from "react"
import { useClientOrders, usePrefetchClientOrders } from "@/hooks/garment-order/use-client-orders"
import { CLIENT_NO_PATTERN } from "@/lib/constants/tailor-form"
import { cn } from "@/lib/utils"
import { formatDueDate } from "@/lib/utils/date"
import type { ClientOrderSummary } from "@/types/garment-order"

interface LastOrderDropdownProps {
  clientNo: string
  garmentType: string
  // "YYYY-MM-DD" shown in the closed field, "" for none.
  lastOrderDate: string
  className?: string
}

interface Column {
  label: string
  // Fixed, so the skeleton and the loaded table line up exactly.
  width: number
  align: "left" | "right"
  bold?: boolean
  value: (order: ClientOrderSummary) => string | number
}

function formatAmount(value: number): string {
  return value.toLocaleString("en-US", { maximumFractionDigits: 2 })
}

const COLUMNS: Column[] = [
  { label: "Book Date", width: 112, align: "left", bold: true, value: (o) => formatDueDate(o.bookDate) },
  { label: "Record", width: 70, align: "left", value: (o) => o.orderId },
  { label: "Delivery", width: 112, align: "left", value: (o) => formatDueDate(o.deliveryDate) },
  { label: "Qty", width: 52, align: "right", bold: true, value: (o) => o.quantity },
  { label: "Tailoring", width: 88, align: "right", value: (o) => formatAmount(o.tailoringAmount) },
  { label: "Cloth", width: 82, align: "right", value: (o) => formatAmount(o.clothAmount) },
  { label: "Shilling", width: 82, align: "right", value: (o) => formatAmount(o.shillingAmt) },
  { label: "Others", width: 82, align: "right", value: (o) => formatAmount(o.othersAmt) },
  { label: "Total", width: 88, align: "right", bold: true, value: (o) => formatAmount(o.totalAmt) },
  { label: "Advance", width: 88, align: "right", value: (o) => formatAmount(o.advanceAmt) },
  { label: "Balance", width: 88, align: "right", bold: true, value: (o) => formatAmount(o.balanceAmt) },
]
const TABLE_WIDTH = COLUMNS.reduce((sum, column) => sum + column.width, 0)
const SKELETON_ROWS = 3

const cell = "h-8 truncate px-2.5"

function OrdersTable({ children }: { children: ReactNode }) {
  return (
    <table style={{ width: TABLE_WIDTH }} className="table-fixed text-[14px] whitespace-nowrap tabular-nums text-[#1B2233]">
      <thead className="sticky top-0 bg-[#F1EEE6] text-[#444C60]">
        <tr>
          {COLUMNS.map(({ label, width, align }) => (
            <th key={label} style={{ width }} className={cn(cell, "font-semibold", align === "right" ? "text-right" : "text-left")}>
              {label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>{children}</tbody>
    </table>
  )
}

function OrdersSkeleton() {
  return (
    <div role="status" aria-label="Loading orders">
      <OrdersTable>
        {Array.from({ length: SKELETON_ROWS }, (_, row) => (
          <tr key={row} className="border-t border-[#E9E4D8]">
            {COLUMNS.map(({ label, align }) => (
              <td key={label} className={cell}>
                <div className={cn("sk h-3.5 w-3/4", align === "right" && "ml-auto")} />
              </td>
            ))}
          </tr>
        ))}
      </OrdersTable>
    </div>
  )
}

function OrdersList({ clientNo, garmentType }: { clientNo: string; garmentType: string }) {
  const orders = useClientOrders(clientNo, garmentType)
  if (orders.length === 0) {
    return <p className="px-3 py-2 text-[14px] font-medium text-[#444C60]">No previous orders on this sheet.</p>
  }
  return (
    <OrdersTable>
      {orders.map((order) => (
        <tr key={order.orderId} className="animate-in border-t border-[#E9E4D8] duration-200 fade-in-0 motion-reduce:animate-none">
          {COLUMNS.map(({ label, align, bold, value }) => (
            <td
              key={label}
              className={cn(
                cell,
                align === "right" && "text-right",
                bold && "font-bold",
                label === "Balance" && order.balanceAmt > 0 && "text-[#A12B1D]"
              )}
            >
              {value(order)}
            </td>
          ))}
        </tr>
      ))}
    </OrdersTable>
  )
}

class OrdersErrorBoundary extends Component<{ onRetry: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  retry = () => {
    this.props.onRetry()
    this.setState({ failed: false })
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <p role="alert" className="flex items-center gap-3 px-3 py-2 text-[14px] font-medium text-[#A12B1D]">
        Couldn&apos;t load orders — check the connection.
        <button type="button" onClick={this.retry} className="font-bold underline">
          Try again
        </button>
      </p>
    )
  }
}

// The client strip's Last Order field: shows the date, and opens to the client's
// recent orders on this sheet (last saved first) with quantities and amounts.
export function LastOrderDropdown({ clientNo, garmentType, lastOrderDate, className }: LastOrderDropdownProps) {
  const [open, setOpen] = useState(false)
  const prefetch = usePrefetchClientOrders()
  const normalized = clientNo.trim().toUpperCase()
  const canOpen = CLIENT_NO_PATTERN.test(normalized)
  const isOpen = open && canOpen

  return (
    <div
      className="relative"
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}
      onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
    >
      <button
        type="button"
        // Out of the Tab order like the read-only field it replaces, so tabbing
        // still goes from Phone No. straight to the measurements.
        tabIndex={-1}
        onPointerEnter={() => canOpen && prefetch(normalized, garmentType)}
        onClick={() => setOpen(!isOpen)}
        disabled={!canOpen}
        aria-expanded={isOpen}
        aria-label="Last order details"
        title={canOpen ? "Show this client's previous orders" : "Load a client to see their previous orders"}
        className={cn("flex items-center justify-between border text-left disabled:cursor-default", className)}
      >
        {formatDueDate(lastOrderDate || null)}
        <ChevronDown
          className={cn(
            "size-4 shrink-0 transition-transform duration-200 motion-reduce:transition-none",
            !canOpen && "opacity-40",
            isOpen && "rotate-180"
          )}
        />
      </button>

      {isOpen && (
        <div
          tabIndex={-1}
          className="absolute top-full right-0 z-30 mt-1 max-h-[300px] w-max min-w-full origin-top-right animate-in overflow-y-auto rounded-[5px] border border-[#6A6F7E] bg-white shadow-[0_8px_24px_rgba(15,22,38,0.28)] outline-none duration-200 ease-out fade-in-0 slide-in-from-top-2 motion-reduce:animate-none"
        >
          <QueryErrorResetBoundary>
            {({ reset }) => (
              <OrdersErrorBoundary key={`${normalized}/${garmentType}`} onRetry={reset}>
                <Suspense fallback={<OrdersSkeleton />}>
                  <OrdersList clientNo={normalized} garmentType={garmentType} />
                </Suspense>
              </OrdersErrorBoundary>
            )}
          </QueryErrorResetBoundary>
        </div>
      )}
    </div>
  )
}
