"use client"

import { useState, type FormEvent, type ReactNode } from "react"
import { Eye, EyeOff, Loader2, Lock } from "lucide-react"
import { BackButton } from "@/components/tailor-shared/back-button"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { expireSession } from "@/lib/api/tailor-session"

// Asks the signed-in tailor for their password again before showing `children`,
// which don't mount (or load anything) until then. The unlock lives only in this
// component, so leaving or reloading the page locks it again.
export function PasswordGate({ title, children }: { title: string; children: ReactNode }) {
  const [unlocked, setUnlocked] = useState(false)
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!password.trim()) return setError("Enter your password.")
    setLoading(true)
    setError("")
    try {
      const res = await fetch("/api/auth/tailor-verify-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      })
      if (res.ok) return setUnlocked(true)
      if (res.status === 401) return expireSession()
      setError(res.status === 403 ? "Incorrect password. Try again." : "Could not check the password. Try again.")
      setPassword("")
    } catch {
      setError("Could not check the password. Check your internet connection.")
    } finally {
      setLoading(false)
    }
  }

  if (unlocked) return children

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-4">
          <BackButton href="/tailor/categories" />
        </div>
        <form onSubmit={handleSubmit} className="space-y-4 rounded-xl border border-[#DDD8CC] bg-white p-6 shadow-sm">
          <div className="flex items-center gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#1F2A44] text-[#E3C894]">
              <Lock className="size-5" />
            </span>
            <div>
              <h1 className="text-lg font-bold text-[#1F2A44]">{title} is locked</h1>
              <p className="text-sm text-[#5B6377]">Enter your login password to continue.</p>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="gate-password" className="text-xs font-semibold tracking-wide text-[#5B6377] uppercase">Password</Label>
            <div className="relative">
              <Input
                id="gate-password"
                type={showPassword ? "text" : "password"}
                // Not "current-password": the browser would fill in the saved
                // password, and anyone at the computer could walk in.
                autoComplete="new-password"
                autoFocus
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                aria-invalid={error !== ""}
                className="h-11 border-[#DDD8CC] bg-white pr-10 focus-visible:border-[#B08D57] focus-visible:ring-[#B08D57]/30"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute top-1/2 right-2.5 flex size-7 -translate-y-1/2 items-center justify-center rounded text-[#6B7285] hover:text-[#1F2A44]"
              >
                {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </div>

          {error && (
            <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-600">
              {error}
            </p>
          )}

          <Button type="submit" disabled={loading} className="h-11 w-full bg-[#1F2A44] text-sm font-semibold text-white hover:bg-[#2A3A5E]">
            {loading ? <><Loader2 className="mr-2 size-4 animate-spin" />Checking…</> : "Unlock"}
          </Button>
        </form>
      </div>
    </div>
  )
}
