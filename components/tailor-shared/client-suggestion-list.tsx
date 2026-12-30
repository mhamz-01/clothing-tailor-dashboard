"use client"

import { useEffect, useRef } from "react"
import { cn } from "@/lib/utils"
import type { ClientRow } from "@/types/garment-order"

interface ClientSuggestionListProps {
  clients: ClientRow[]
  isLoading: boolean
  isError: boolean
  // Row highlighted with the arrow keys, -1 for none.
  activeIndex: number
  onSelect: (client: ClientRow) => void
}

// Drop list under a client strip field. The parent must be `relative`.
export function ClientSuggestionList({ clients, isLoading, isError, activeIndex, onSelect }: ClientSuggestionListProps) {
  const activeRef = useRef<HTMLLIElement>(null)

  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: "nearest" })
  }, [activeIndex])

  const message = isLoading
    ? "Searching…"
    : isError
      ? "Search failed — check the connection."
      : clients.length === 0
        ? "No matching client."
        : null

  return (
    <div
      // Keeps focus in the input, so its blur doesn't close the list before the click lands.
      onMouseDown={(e) => e.preventDefault()}
      className="absolute top-full left-0 z-30 mt-1 max-h-[280px] w-full min-w-[420px] overflow-y-auto rounded-[5px] border border-tl-line bg-tl-field shadow-[0_8px_24px_rgba(6,46,47,0.28)]"
    >
      {message ? (
        <p role="status" className="px-3 py-2 text-[14px] font-medium text-tl-soft">
          {message}
        </p>
      ) : (
        <ul role="listbox" aria-label="Matching clients">
          {clients.map((client, index) => (
            <li
              key={client.clientId}
              ref={index === activeIndex ? activeRef : undefined}
              role="option"
              aria-selected={index === activeIndex}
              onClick={() => onSelect(client)}
              className={cn(
                "grid cursor-pointer grid-cols-[72px_1fr_auto] items-center gap-3 border-b border-tl-rule px-3 py-2 text-[15px] text-tl-ink last:border-b-0 hover:bg-tl-tint",
                index === activeIndex && "bg-tl-tint hover:bg-tl-tint"
              )}
            >
              <span className="font-bold whitespace-nowrap">{client.clientNo}</span>
              <span className="truncate font-medium">{client.clientName}</span>
              <span className="whitespace-nowrap tabular-nums text-tl-soft">{client.phoneNo}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
