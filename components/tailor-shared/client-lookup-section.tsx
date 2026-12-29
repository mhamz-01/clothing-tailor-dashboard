"use client"

import { useState, type KeyboardEvent } from "react"
import { AddClientModal } from "@/components/tailor-shared/add-client-modal"
import { ClientNoInput } from "@/components/tailor-shared/client-no-input"
import { ClientStripNote } from "@/components/tailor-shared/client-strip-note"
import { ClientSuggestionList } from "@/components/tailor-shared/client-suggestion-list"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useClientSuggestions } from "@/hooks/shared/use-client-suggestions"
import { FIELD_CLASS } from "@/lib/constants/tailor-form"
import { cn } from "@/lib/utils"
import { formatDueDate } from "@/lib/utils/date"
import type { ClientRow, ClientSuggestionField } from "@/types/garment-order"
import type { HistoryGarmentType } from "@/types/order-history"

interface ClientNoValidation {
  status: "idle" | "checking" | "ok" | "invalid_format" | "existing"
  message: string
}

interface ClientLookupSectionProps {
  clientNo: string
  clientNoValidation: ClientNoValidation
  bookDate: string
  // Book Date ("YYYY-MM-DD") of the looked-up client's most recent order, or
  // "" when no client is loaded / the client has no order on file.
  lastOrderDate: string
  recordNo: string
  pBal: string
  clientName: string
  phoneNo: string
  onClientNoChange: (value: string) => void
  onBookDateChange: (value: string) => void
  onPBalChange: (value: string) => void
  onClientNameChange: (value: string) => void
  onPhoneNoChange: (value: string) => void
  onSearchRecord: () => void
  // When given, the Record No. box becomes editable and Enter/search runs
  // onSearchRecord (Waistcoat/Pant/Coat/Shirt). Omitted on Shalwar Kameez,
  // where the box stays a read-only system counter.
  onRecordNoChange?: (value: string) => void
  onSearchClientName: () => void
  onSearchPhone: () => void
  onSearchClientNo: () => void
  onAddClient: (client: { clientNo: string; clientName: string; phoneNo: string }) => void
  onSelectExistingClient: (client: ClientRow) => void
  onClientDeleted: (clientNo: string) => void
  // Passed through to the Add Client modal (clients.order_type of a new client).
  orderType?: HistoryGarmentType
}

function SearchIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5">
      <circle cx="5" cy="5" r="3.3" />
      <line x1="7.6" y1="7.6" x2="10.5" y2="10.5" />
    </svg>
  )
}

const rowLabel = "text-[18px] font-bold whitespace-nowrap text-[#2A3550]"
const field = cn(FIELD_CLASS, "h-9 w-full text-[18px]")
// As tall as the field beside it; the thick navy border and tint set it apart
// from the grey-bordered inputs, so it reads as a button.
const stripBtn =
  "flex h-9 w-10 shrink-0 cursor-pointer items-center justify-center rounded-[5px] border-2 border-[#1F2A44] bg-[#E8EDF7] text-[#1F2A44] hover:bg-[#1F2A44] hover:text-white focus-visible:ring-[3px] focus-visible:ring-[#1F2A44]/30 focus-visible:outline-none"

// "Client strip" — the identity grid a tailor fills or searches by. Mirrors
// the Claude Design spec (Shalwar Kameez Dashboard.dc.html): a 6-track
// auto/1fr/auto/1fr/auto/1fr grid, with Client Name and Phone No. as wide as the
// Client No. field above them (client request: any wider was far too long), and
// P-Bal and Last Order beside them under Book Date.
// The Shirt Options column (Nokdar Tera / Chalk Asten / Kuf Dbl Kaj) from the
// spec was dropped per client request.
const VALIDATION_TONE: Record<ClientNoValidation["status"], string> = {
  idle: "",
  checking: "text-[#444C60]",
  ok: "text-[#1E6B45]",
  invalid_format: "text-[#A12B1D]",
  // Existing client is informational, not an error -- their previous order
  // gets loaded into the form rather than blocking the save.
  existing: "text-[#1E6B45]",
}

export function ClientLookupSection({
  clientNo,
  clientNoValidation,
  bookDate,
  lastOrderDate,
  recordNo,
  pBal,
  clientName,
  phoneNo,
  onClientNoChange,
  onBookDateChange,
  onPBalChange,
  onClientNameChange,
  onPhoneNoChange,
  onSearchRecord,
  onRecordNoChange,
  onSearchClientName,
  onSearchPhone,
  onSearchClientNo,
  onAddClient,
  onSelectExistingClient,
  onClientDeleted,
  orderType,
}: ClientLookupSectionProps) {
  const [isAddClientOpen, setIsAddClientOpen] = useState(false)
  const suggestions = useClientSuggestions()
  const [activeIndex, setActiveIndex] = useState(-1)

  function suggest(field: ClientSuggestionField, value: string) {
    setActiveIndex(-1)
    suggestions.type(field, value)
  }

  function selectSuggestion(client: ClientRow) {
    suggestions.close()
    onSelectExistingClient(client)
  }

  // Runs in the capture phase, ahead of the inputs' own key handling: with a
  // row highlighted Enter picks it; otherwise Enter closes the list and falls
  // through to the field's normal search.
  function handleSuggestionKeys(e: KeyboardEvent, field: ClientSuggestionField) {
    if (e.key === "Enter") {
      const picked = suggestions.openField === field ? suggestions.clients[activeIndex] : undefined
      if (picked) {
        e.preventDefault()
        e.stopPropagation()
        selectSuggestion(picked)
      } else {
        suggestions.close()
      }
      return
    }
    if (suggestions.openField !== field) return
    if (e.key === "Escape") {
      e.preventDefault()
      suggestions.close()
    } else if ((e.key === "ArrowDown" || e.key === "ArrowUp") && suggestions.clients.length > 0) {
      e.preventDefault()
      const last = suggestions.clients.length - 1
      setActiveIndex((i) => (e.key === "ArrowDown" ? (i >= last ? 0 : i + 1) : i <= 0 ? last : i - 1))
    }
  }

  function renderSuggestions(field: ClientSuggestionField) {
    if (suggestions.openField !== field) return null
    return (
      <ClientSuggestionList
        clients={suggestions.clients}
        isLoading={suggestions.isLoading}
        isError={suggestions.isError}
        activeIndex={activeIndex}
        onSelect={selectSuggestion}
      />
    )
  }

  return (
    // relative z-20: the drop list has to paint over the panels below the strip.
    <div className="relative z-20 shrink-0 rounded-lg border border-[#857F70] bg-white px-2.5 py-2 shadow-[0_1px_3px_rgba(31,42,68,0.12)]">
      <div className="grid grid-cols-[auto_1fr_auto_1fr_auto_1fr] items-center gap-x-2.5 gap-y-1.5">
        <Label className={rowLabel}>Client No.</Label>
        <div className="flex flex-col gap-0.5">
          <div className="flex gap-1">
            <ClientNoInput
              value={clientNo}
              onChange={onClientNoChange}
              invalid={clientNoValidation.status === "invalid_format"}
              className="h-9"
              inputClassName="text-[16px]"
              onEnter={onSearchClientNo}
            />
            <button
              type="button"
              onClick={() => setIsAddClientOpen(true)}
              className={cn(stripBtn, "w-auto px-3 text-[16px] font-bold whitespace-nowrap")}
            >
              Add
            </button>
          </div>
          {clientNoValidation.message && (
            <span className={cn("text-[11px] font-semibold", VALIDATION_TONE[clientNoValidation.status])}>
              {clientNoValidation.message}
            </span>
          )}
        </div>

        <Label className={rowLabel}>Book Date</Label>
        <Input type="date" value={bookDate} onChange={(e) => onBookDateChange(e.target.value)} className={cn(field, "tabular-nums")} />

        <Label className={rowLabel}>Record No.</Label>
        <div className="flex gap-1">
          <Input
            value={recordNo}
            readOnly={!onRecordNoChange}
            onChange={onRecordNoChange ? (e) => onRecordNoChange(e.target.value) : undefined}
            onKeyDown={onRecordNoChange ? (e) => e.key === "Enter" && onSearchRecord() : undefined}
            title={
              onRecordNoChange
                ? "Type a Record No. and press Enter to open that order"
                : "System-tracked — increments automatically on save"
            }
            className={cn(field, "tabular-nums", !onRecordNoChange && "bg-[#F1EEE6] text-[#444C60]")}
          />
          <button
            type="button"
            onClick={onSearchRecord}
            aria-label="Search record"
            className={stripBtn}
          >
            <SearchIcon />
          </button>
        </div>

        <Label className={rowLabel}>Client Name</Label>
        <div className="relative flex gap-1" onKeyDownCapture={(e) => handleSuggestionKeys(e, "clientName")}>
          <Input
            value={clientName}
            onChange={(e) => {
              onClientNameChange(e.target.value)
              suggest("clientName", e.target.value)
            }}
            onBlur={() => suggestions.close("clientName")}
            autoComplete="off"
            onKeyDown={(e) => e.key === "Enter" && onSearchClientName()}
            placeholder="Enter client name"
            className={field}
          />
          <button
            type="button"
            onClick={onSearchClientName}
            aria-label="Search client name"
            className={stripBtn}
          >
            <SearchIcon />
          </button>
          {renderSuggestions("clientName")}
        </div>
        <Label className={rowLabel}>P-Bal</Label>
        <Input type="number" value={pBal} onChange={(e) => onPBalChange(e.target.value)} className={cn(field, "text-right tabular-nums")} />

        <Label className={cn(rowLabel, "col-start-1")}>Phone No.</Label>
        <div className="relative flex gap-1" onKeyDownCapture={(e) => handleSuggestionKeys(e, "phoneNo")}>
          <Input
            type="tel"
            value={phoneNo}
            onChange={(e) => {
              onPhoneNoChange(e.target.value)
              suggest("phoneNo", e.target.value)
            }}
            onBlur={() => suggestions.close("phoneNo")}
            autoComplete="off"
            onKeyDown={(e) => e.key === "Enter" && onSearchPhone()}
            placeholder="03XXXXXXXXX"
            className={cn(field, "tabular-nums")}
          />
          <button
            type="button"
            onClick={onSearchPhone}
            aria-label="Search phone"
            className={stripBtn}
          >
            <SearchIcon />
          </button>
          {renderSuggestions("phoneNo")}
        </div>

        <Label className={rowLabel}>Last Order</Label>
        <Input
          readOnly
          tabIndex={-1}
          value={formatDueDate(lastOrderDate || null)}
          aria-label="Last order date"
          className={cn(field, "bg-[#F1EEE6] tabular-nums text-[#444C60]")}
        />

        {/* The free corner under Record No. */}
        <div className="col-span-2 col-start-5 row-span-2 row-start-2 h-full min-w-0">
          <ClientStripNote clientName={clientName} lastOrderDate={lastOrderDate} />
        </div>
      </div>

      <AddClientModal
        open={isAddClientOpen}
        onOpenChange={setIsAddClientOpen}
        onAdd={onAddClient}
        onSelectExisting={onSelectExistingClient}
        onClientDeleted={onClientDeleted}
        orderType={orderType}
      />
    </div>
  )
}
