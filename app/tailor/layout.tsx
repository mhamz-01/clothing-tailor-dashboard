"use client"

import type { ReactNode } from "react"
import { usePathname } from "next/navigation"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { TailorSessionGuard } from "@/components/tailor-auth/tailor-session-guard"

// Lives here (the layout shared by every app/tailor/** route) rather than
// down in app/tailor/(portal)/layout.tsx -- orders/shalwar-kameez is a
// sibling of the (portal) route group, not nested inside it, so a provider
// placed there alone never reaches it (see use-shalwar-kameez-form.ts's
// "No QueryClient set" error). One instance for the whole tailor module,
// separate from app/(admin)/layout.tsx's.
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 30,
      refetchOnWindowFocus: true,
    },
  },
})

export default function TailorModuleLayout({ children }: { children: ReactNode }) {
  const isLoginPage = usePathname() === "/tailor/login"

  return (
    <QueryClientProvider client={queryClient}>
      <div data-theme="tailor" className="min-h-screen font-[family-name:var(--font-inter)]">{children}</div>
      {!isLoginPage && <TailorSessionGuard />}
    </QueryClientProvider>
  )
}
