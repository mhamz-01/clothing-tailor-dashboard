import { ArrowLeft } from "lucide-react"
import Link from "next/link"

export function BackButton({ href, label = "Back" }: { href: string; label?: string }) {
  return (
    <Link
      href={href}
      className="flex h-10 w-fit shrink-0 items-center gap-2 rounded-lg border-2 border-[#1F2A44] bg-white px-3.5 text-sm font-bold text-[#1F2A44] hover:bg-[#1F2A44] hover:text-white focus-visible:ring-[3px] focus-visible:ring-[#1F2A44]/30 focus-visible:outline-none"
    >
      <ArrowLeft className="size-4" strokeWidth={2.5} />
      {label}
    </Link>
  )
}
