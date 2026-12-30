"use client"

import type { ReactNode } from "react"
import { useRouter } from "next/navigation"
import { LogOut } from "lucide-react"
import { signOut } from "@/lib/api/tailor-session"

// QueryClientProvider lives up in app/tailor/layout.tsx instead -- it needs
// to cover orders/shalwar-kameez too, which is a sibling of this (portal)
// route group, not nested inside it.
export default function TailorPortalLayout({ children }: { children: ReactNode }) {
  const router = useRouter()

  async function handleLogout() {
    await signOut()
    router.push("/tailor/login")
  }

  return (
    <div className="min-h-screen bg-linear-160 from-tl-page to-tl-page-end">
      <button
        onClick={handleLogout}
        className="fixed top-4 right-4 z-10 flex items-center gap-1.5 rounded-full border border-tl-edge bg-tl-field px-3 py-1.5 text-xs font-bold text-tl-bar shadow-sm hover:border-tl-main hover:text-tl-bar"
      >
        <LogOut className="size-3.5" />
        Logout
      </button>
      {children}
    </div>
  )
}
