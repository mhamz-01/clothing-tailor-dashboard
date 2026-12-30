import { ArrowLeft } from "lucide-react"
import Link from "next/link"

export function BackButton({ href, label = "Back" }: { href: string; label?: string }) {
  return (
    <Link
      href={href}
      className="flex h-10 w-fit shrink-0 items-center gap-2 rounded-lg border-2 border-tl-main bg-tl-field px-3.5 text-sm font-bold text-tl-bar hover:bg-tl-main hover:text-white focus-visible:ring-[3px] focus-visible:ring-tl-main/30 focus-visible:outline-none"
    >
      <ArrowLeft className="size-4" strokeWidth={2.5} />
      {label}
    </Link>
  )
}
