"use client"

import { Suspense, useEffect, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { BrandLoader } from "@/components/brand-loader"
import { ChangePasswordModal } from "@/components/tailor-auth/change-password-modal"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Eye, EyeOff, Loader2, Lock, User } from "lucide-react"
import Image from "next/image"
import { BRAND_LOADER_COMPLETE_MS } from "@/lib/constants/ui"

// Shown after the inactivity sign-out (/tailor/login?expired=1).
function ExpiredNotice() {
  if (!useSearchParams().has("expired")) return null
  return (
    <p role="status" className="mb-5 rounded-md border border-tl-warn bg-tl-warn-soft px-3 py-2 text-xs font-medium text-tl-warn">
      You were signed out after 45 minutes without activity. Please sign in again.
    </p>
  )
}

// Played once after signing in: the whole logo animation, then on to the categories.
// Leaves while the finished logo is up. If the next page is not ready by then, the
// animation just carries on as a normal loader.
function WelcomeIntro() {
  const router = useRouter()

  useEffect(() => {
    router.prefetch("/tailor/categories")
    const isReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    // replace: Back must not return here, since the ?expired address signs out.
    const timer = window.setTimeout(() => router.replace("/tailor/categories"), isReducedMotion ? 0 : BRAND_LOADER_COMPLETE_MS)
    return () => window.clearTimeout(timer)
  }, [router])

  return <BrandLoader label="Welcome" />
}

export default function TailorLoginPage() {
  const router = useRouter()
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [isIntroPlaying, setIsIntroPlaying] = useState(false)
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError("")

    const res = await fetch("/api/auth/tailor-login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    })

    setLoading(false)

    if (!res.ok) {
      const errorData = await res.json()
      setError(errorData.error || "Invalid username or password.")
      return
    }

    // Signing back in after the inactivity sign-out goes straight to work.
    if (new URLSearchParams(window.location.search).has("expired")) router.replace("/tailor/categories")
    else setIsIntroPlaying(true)
  }

  if (isIntroPlaying) return <WelcomeIntro />

  return (
    <div className="grid min-h-dvh grid-cols-1 bg-linear-160 from-tl-page to-tl-page-end lg:grid-cols-2">
      {/* Brand half */}
      <aside className="relative hidden overflow-hidden bg-[radial-gradient(ellipse_at_top_left,var(--loader-from)_0%,var(--loader-mid)_50%,var(--loader-to)_100%)] lg:flex lg:flex-col lg:items-center lg:justify-center lg:p-12">
        <div className="pointer-events-none absolute -top-24 -left-24 size-72 rounded-full border border-tl-gold/25" />
        <div className="pointer-events-none absolute -right-20 -bottom-20 size-80 rounded-full border border-tl-gold/20" />
        <div className="pointer-events-none absolute right-12 bottom-12 size-40 rounded-full border border-tl-gold/15" />

        <div className="anim-fade-up relative flex max-w-md flex-col items-center text-center">
          <div className="relative mb-8 size-40">
            <Image src="/paradise-tailor-logo-darkbackground.png" alt="Paradise Tailor" fill className="object-contain" priority />
          </div>
          <h2 className="text-4xl font-bold tracking-tight text-white">Paradise Tailor</h2>
          <p className="mt-2 font-[family-name:var(--font-urdu)] text-2xl leading-loose text-tl-gold">پیراڈائز ٹیلر</p>
          <div className="my-6 h-[3px] w-14 rounded-full bg-tl-accent" />
          <p className="text-base leading-relaxed text-tl-on-bar">
            Measurements, orders and receipts for every garment, all in one place.
          </p>
        </div>
      </aside>

      {/* Form half */}
      <main className="flex items-center justify-center px-6 py-10">
        <div className="anim-fade-up w-full max-w-sm" style={{ "--anim-delay": "120ms" } as React.CSSProperties}>
          <div className="mb-8 flex flex-col items-center text-center lg:items-start lg:text-left">
            <div className="relative mb-4 size-20 lg:hidden">
              <Image src="/paradise-tailor-logo-lightbackground.png" alt="Paradise Tailor" fill className="object-contain" priority />
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-tl-bar">Welcome back</h1>
            <p className="mt-1.5 text-sm text-tl-soft">
              Sign in to continue &middot;{" "}
              <span className="font-[family-name:var(--font-urdu)]">جاری رکھنے کے لیے لاگ ان کریں</span>
            </p>
            <div className="mt-4 h-[3px] w-10 rounded-full bg-tl-accent" />
          </div>

          <Suspense>
            <ExpiredNotice />
          </Suspense>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-1.5">
              <Label htmlFor="username" className="text-xs font-semibold tracking-wide text-tl-soft uppercase">Username</Label>
              <div className="relative">
                <User className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-tl-soft" />
                <Input
                  id="username"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="username"
                  className="h-11 border-tl-edge bg-tl-field pl-9 focus-visible:border-tl-main focus-visible:ring-tl-main/30"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password" className="text-xs font-semibold tracking-wide text-tl-soft uppercase">Password</Label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-tl-soft" />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="h-11 border-tl-edge bg-tl-field pr-10 pl-9 focus-visible:border-tl-main focus-visible:ring-tl-main/30"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute top-1/2 right-2.5 flex size-7 -translate-y-1/2 items-center justify-center rounded text-tl-soft hover:text-tl-bar"
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>

            {error && (
              <p role="alert" className="rounded-md border border-tl-danger bg-tl-danger-soft px-3 py-2 text-xs font-medium text-tl-danger">
                {error}
              </p>
            )}

            <Button type="submit" disabled={loading} className="h-11 w-full bg-tl-main text-sm font-semibold text-white hover:bg-tl-main-hover">
              {loading ? <><Loader2 className="mr-2 size-4 animate-spin" />Signing in...</> : "Sign In"}
            </Button>
          </form>

          <button
            type="button"
            onClick={() => setIsChangePasswordOpen(true)}
            className="mt-5 w-full text-center text-xs font-medium text-tl-warn hover:text-tl-bar lg:text-left"
          >
            Change Password
          </button>
        </div>
      </main>

      <ChangePasswordModal
        open={isChangePasswordOpen}
        onOpenChange={setIsChangePasswordOpen}
        username={username}
        onUsernameChange={setUsername}
      />
    </div>
  )
}
