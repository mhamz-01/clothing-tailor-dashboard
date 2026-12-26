"use client"

import { Info, TriangleAlert, X } from "lucide-react"
import { useEffect, useState } from "react"
import { TOAST_DURATION_MS } from "@/lib/constants/ui"
import { cn } from "@/lib/utils"
import type { StatusKind } from "@/types/shalwar-kameez"

type VisibleKind = Exclude<StatusKind, "idle">

interface StatusToastProps {
  statusMsg: string
  statusKind: StatusKind
  onDismiss: () => void
}

const EXIT_MS = 220

const CARD_STYLES: Record<VisibleKind, string> = {
  loading: "bg-[#1F2A44]",
  info: "bg-[#1F2A44]",
  success: "bg-[#14753F]",
  error: "bg-[#B3221A]",
}

// Spinning ring of gold stitches with a needle running round it.
function StitchLoader() {
  return (
    <svg viewBox="0 0 40 40" fill="none" className="status-spin size-10">
      <circle cx="20" cy="20" r="16" stroke="#F2B63C" strokeOpacity="0.3" strokeWidth="3" />
      <path d="M20 4a16 16 0 1 1-13.86 8" stroke="#F2B63C" strokeWidth="3.5" strokeLinecap="round" strokeDasharray="5.5 5.2" />
      <path d="M12.5 3.2 23.5 4.2 12.5 5.6Z" fill="#fff" />
    </svg>
  )
}

function StatusIcon({ kind }: { kind: VisibleKind }) {
  if (kind === "loading") return <StitchLoader />
  return (
    <span className="status-pop flex size-10 items-center justify-center rounded-full bg-white/20">
      {kind === "success" && (
        <svg viewBox="0 0 24 24" fill="none" className="size-7" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 12.8l4.6 4.6L19 7.6" pathLength={1} className="status-draw" />
        </svg>
      )}
      {kind === "error" && <TriangleAlert className="size-6" strokeWidth={2.5} />}
      {kind === "info" && <Info className="size-6" strokeWidth={2.5} />}
    </span>
  )
}

// Feedback for saving, searching and printing: one card at the top centre that
// changes in place from a loader to its green or red result. Rendered beside the
// board, not inside it, since the board is CSS-scaled and would shrink it. Clicks
// pass through everything but the close button, so it never blocks a field.
//
// `content` is latched so the card can play its exit animation after the hook has
// already gone back to idle.
export function StatusToast({ statusMsg, statusKind, onDismiss }: StatusToastProps) {
  const [content, setContent] = useState<{ msg: string; kind: VisibleKind } | null>(null)
  const [closing, setClosing] = useState(false)

  // Render-time state adjustment rather than an effect, see
  // https://react.dev/learn/you-might-not-need-an-effect#adjusting-some-state-when-a-prop-changes
  const incomingKey = statusMsg && statusKind !== "idle" ? `${statusKind}:${statusMsg}` : ""
  const [lastSyncedKey, setLastSyncedKey] = useState("")
  if (incomingKey !== lastSyncedKey) {
    setLastSyncedKey(incomingKey)
    if (statusMsg && statusKind !== "idle") {
      setContent({ msg: statusMsg, kind: statusKind })
      setClosing(false)
    } else {
      setClosing(true)
    }
  }

  useEffect(() => {
    if (!content || closing) return
    const timer = window.setTimeout(onDismiss, TOAST_DURATION_MS[content.kind])
    return () => window.clearTimeout(timer)
  }, [content, closing, onDismiss])

  useEffect(() => {
    if (!closing || !content) return
    const timer = window.setTimeout(() => setContent(null), EXIT_MS)
    return () => window.clearTimeout(timer)
  }, [closing, content])

  if (!content) return null
  const { msg, kind } = content

  return (
    <div className="pointer-events-none fixed inset-x-0 top-5 z-[60] flex justify-center px-4">
      <div
        className={cn(
          "duration-200 ease-out motion-reduce:animate-none",
          closing ? "animate-out fill-mode-forwards fade-out-0 slide-out-to-top-4" : "animate-in fade-in-0 slide-in-from-top-6"
        )}
      >
        <div
          key={kind === "error" ? msg : "card"}
          role={kind === "error" ? "alert" : "status"}
          data-status={kind}
          className={cn(
            "relative flex min-w-[340px] max-w-[600px] items-center gap-4 overflow-hidden rounded-[14px] py-3.5 pr-3 pl-4 text-white shadow-[0_18px_50px_rgba(10,15,28,0.5)] ring-[3px] ring-white transition-colors duration-300",
            CARD_STYLES[kind],
            kind === "error" && "status-shake"
          )}
        >
          <span key={kind} className="shrink-0">
            <StatusIcon kind={kind} />
          </span>
          <span className="min-w-0 flex-1 text-[18px] leading-snug font-bold">{msg}</span>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss notification"
            className="pointer-events-auto flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-white/80 hover:bg-white/20 hover:text-white"
          >
            <X className="size-5" />
          </button>
          {/* Running stitch while working; afterwards, the time left on screen. */}
          <span
            key={`${kind}:${msg}`}
            aria-hidden
            style={kind === "loading" ? undefined : { animationDuration: `${TOAST_DURATION_MS[kind]}ms` }}
            className={cn("absolute inset-x-0 bottom-0 h-1", kind === "loading" ? "status-stitch" : "status-countdown bg-white/60")}
          />
        </div>
      </div>
    </div>
  )
}
