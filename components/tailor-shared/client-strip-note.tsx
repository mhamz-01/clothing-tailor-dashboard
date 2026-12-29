"use client"

import { useSyncExternalStore } from "react"
import { LogoMark } from "@/components/brand-loader"
import { timeAgo, todayDateInputValue } from "@/lib/utils/date"

const noSubscription = () => () => {}

interface ClientStripNoteProps {
  clientName: string
  lastOrderDate: string // "YYYY-MM-DD", or "" when no past order is loaded
}

// Light filler for the strip's free corner: the logo, today's date and, once a
// client is loaded, how long ago they last ordered. The text stays muted, so it
// never competes with the fields.
export function ClientStripNote({ clientName, lastOrderDate }: ClientStripNoteProps) {
  // Empty on the server, whose date can differ from the shop's.
  const today = useSyncExternalStore(noSubscription, todayDateInputValue, () => "")
  if (!today) return null

  const [year, month, day] = today.split("-").map(Number)
  const date = new Date(year, month - 1, day)
  const name = clientName.trim()
  const title = lastOrderDate ? `Welcome back${name ? `, ${name}` : ""}` : "Paradise Tailor"

  return (
    <div className="flex h-full min-w-0 items-center gap-3 rounded-[6px] border border-dashed border-[#DCCBA3] bg-[#FCFAF5] px-3.5">
      <LogoMark className="size-13 shrink-0 text-[#1F2A44]" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-semibold text-[#565D70]">{title}</p>
        {lastOrderDate && <p className="truncate text-[13px] font-medium text-[#6B7285]">Last order was {timeAgo(lastOrderDate, today)}</p>}
      </div>
      <div className="shrink-0 border-l border-dashed border-[#DCCBA3] pl-3.5 text-right">
        <p className="text-[15px] font-semibold text-[#565D70]">{date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</p>
        <p className="text-[13px] font-medium text-[#6B7285]">{date.toLocaleDateString("en-GB", { weekday: "long" })}</p>
      </div>
    </div>
  )
}
