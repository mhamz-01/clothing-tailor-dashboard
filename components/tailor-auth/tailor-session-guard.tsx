"use client"

import { useEffect, useState } from "react"
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { expireSession, idleTimeLeft, recordActivity, startSession } from "@/lib/api/tailor-session"
import { TAILOR_IDLE_WARNING_MS } from "@/lib/constants/tailor-session"

const ACTIVITY_EVENTS = ["pointerdown", "pointermove", "keydown", "wheel", "touchstart"] as const
// Mouse movement fires constantly; once a second is plenty.
const ACTIVITY_THROTTLE_MS = 1000

// Signs the tailor out after 45 minutes without touching the mouse, keyboard or
// screen, with a notice in the last minute. Render only on signed-in pages.
export function TailorSessionGuard() {
  // Seconds until sign-out while the notice is up, else null.
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null)

  useEffect(() => {
    let lastHandled = 0

    function check(): boolean {
      const left = idleTimeLeft()
      if (left <= 0) {
        expireSession()
        return false
      }
      setSecondsLeft(left <= TAILOR_IDLE_WARNING_MS ? Math.ceil(left / 1000) : null)
      return true
    }

    function handleActivity() {
      const now = Date.now()
      if (now - lastHandled < ACTIVITY_THROTTLE_MS) return
      lastHandled = now
      // Checked first: waking a computer that slept past the limit must sign out,
      // not count the first mouse move as activity.
      if (!check()) return
      recordActivity()
      setSecondsLeft(null)
    }

    startSession()
    const timer = setInterval(check, 1000)
    const options = { capture: true, passive: true }
    for (const event of ACTIVITY_EVENTS) window.addEventListener(event, handleActivity, options)
    return () => {
      clearInterval(timer)
      for (const event of ACTIVITY_EVENTS) window.removeEventListener(event, handleActivity, options)
    }
  }, [])

  return (
    <AlertDialog open={secondsLeft !== null}>
      <AlertDialogContent className="w-full max-w-md gap-3 rounded-[10px] border border-[#DDD8CC] bg-white p-5 shadow-xl">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-[16px] font-bold text-[#1B2233]">Are you still there?</AlertDialogTitle>
          <AlertDialogDescription className="text-[13px] text-[#565D70]">
            You will be signed out in <b className="tabular-nums text-[#A12B1D]">{secondsLeft}</b> seconds because nothing has been
            touched for a while. Anything not saved on this page will be lost.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <Button type="button" className="h-9 bg-[#1F2A44] text-white hover:bg-[#2A3A5E]" onClick={recordActivity}>
            Stay signed in
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
