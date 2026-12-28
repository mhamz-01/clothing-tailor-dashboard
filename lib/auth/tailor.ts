import { jwtVerify, SignJWT } from "jose"
import type { NextResponse } from "next/server"
import { TAILOR_IDLE_LIMIT_MS, TAILOR_RENEW_INTERVAL_MS } from "@/lib/constants/tailor-session"

const SECRET = new TextEncoder().encode(process.env.TAILOR_JWT_SECRET!)

export const TAILOR_COOKIE_NAME = "tailor_token"

// The idle limit, plus slack for the last renewal being up to one interval older
// than the last activity (and for a slow request). The browser signs out at the
// exact limit; this ends the session when no browser is open to do so.
const TAILOR_SESSION_DURATION_S = (TAILOR_IDLE_LIMIT_MS + 2 * TAILOR_RENEW_INTERVAL_MS) / 1000

// Starts a session, or renews one, for the full idle limit from now.
export async function setTailorSession(res: NextResponse, username: string) {
  const token = await new SignJWT({ role: "tailor-customer", username })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${TAILOR_SESSION_DURATION_S}s`)
    .sign(SECRET)
  res.cookies.set(TAILOR_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    maxAge: TAILOR_SESSION_DURATION_S,
    path: "/",
  })
}

// The signed-in tailor's username, or null. maxTokenAge also rejects the old
// 7-day tokens, which carry no issue time.
export async function verifyTailorToken(token: string | undefined): Promise<string | null> {
  if (!token) return null
  try {
    const { payload } = await jwtVerify(token, SECRET, { maxTokenAge: TAILOR_SESSION_DURATION_S })
    return payload.role === "tailor-customer" && typeof payload.username === "string" ? payload.username : null
  } catch {
    return null
  }
}
