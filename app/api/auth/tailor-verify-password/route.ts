import { NextResponse, type NextRequest } from "next/server"
import bcrypt from "bcryptjs"
import { TAILOR_COOKIE_NAME, verifyTailorToken } from "@/lib/auth/tailor"
import { fetchTailorCredentialByUsername } from "@/lib/queries/tailor-auth"

// Re-checks the signed-in tailor's own password before Settings opens. The
// username comes from the session, never from the request. 401 means the session
// is over, 403 a wrong password.
export async function POST(req: NextRequest) {
  const username = await verifyTailorToken(req.cookies.get(TAILOR_COOKIE_NAME)?.value)
  if (!username) return NextResponse.json({ error: "Session expired." }, { status: 401 })

  const { password } = await req.json()
  if (typeof password !== "string" || !password.trim()) {
    return NextResponse.json({ error: "Password is required." }, { status: 400 })
  }

  const credential = await fetchTailorCredentialByUsername(username)
  if (!credential || !credential.is_active) return NextResponse.json({ error: "Session expired." }, { status: 401 })

  // Trimmed like the login does, so the same typing works in both places.
  const passwordMatches = await bcrypt.compare(password.trim(), credential.password_hash)
  if (!passwordMatches) return NextResponse.json({ error: "Incorrect password." }, { status: 403 })

  return NextResponse.json({ ok: true })
}
