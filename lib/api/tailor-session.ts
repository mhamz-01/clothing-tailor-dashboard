import { TAILOR_IDLE_LIMIT_MS, TAILOR_RENEW_INTERVAL_MS } from "@/lib/constants/tailor-session"

// Browser side of the tailor session: when they were last active, and keeping the
// login cookie renewed while they are.

// Shared between tabs, so working in one keeps the others signed in.
const ACTIVITY_KEY = "tailor-last-activity"

let lastActivity = 0
let lastRenewal = 0
let renewal: Promise<void> | null = null
let ended = false

export function idleTimeLeft(): number {
  const latest = Math.max(lastActivity, Number(localStorage.getItem(ACTIVITY_KEY)))
  return latest + TAILOR_IDLE_LIMIT_MS - Date.now()
}

// Leaves by a full page load, so nothing of the open sheet stays in memory.
// proxy.ts drops the login cookie for this address.
export function expireSession() {
  if (ended) return
  ended = true
  window.location.replace("/tailor/login?expired=1")
}

async function renew() {
  try {
    const res = await fetch("/api/auth/tailor-session", { method: "POST" })
    if (res.ok) lastRenewal = Date.now()
    else if (res.status === 401 && !ended) expireSession()
  } catch {
    // Offline: the next activity tries again.
  }
}

export function recordActivity() {
  if (ended) return
  const now = Date.now()
  lastActivity = now
  localStorage.setItem(ACTIVITY_KEY, String(now))
  if (!renewal && now - lastRenewal >= TAILOR_RENEW_INTERVAL_MS) {
    renewal = renew().finally(() => {
      renewal = null
    })
  }
}

// A signed-in page opened: the server has just accepted the session.
export function startSession() {
  ended = false
  recordActivity()
}

// Logout button. Waits for a renewal already on its way: its answer would
// otherwise put the cookie back after the logout removed it.
export async function signOut() {
  ended = true
  try {
    await renewal
    await fetch("/api/auth/tailor-logout", { method: "POST" })
  } catch (error) {
    // Still signed in, so the inactivity limit has to keep applying.
    ended = false
    throw error
  }
}
