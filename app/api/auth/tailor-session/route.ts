import { NextResponse, type NextRequest } from "next/server"
import { setTailorSession, TAILOR_COOKIE_NAME, verifyTailorToken } from "@/lib/auth/tailor"

// Renews the tailor's session. Called while they are working, see
// components/tailor-auth/tailor-session-guard.tsx.
export async function POST(req: NextRequest) {
  const username = await verifyTailorToken(req.cookies.get(TAILOR_COOKIE_NAME)?.value)
  if (!username) return NextResponse.json({ error: "Session expired." }, { status: 401 })

  const res = NextResponse.json({ ok: true })
  await setTailorSession(res, username)
  return res
}
