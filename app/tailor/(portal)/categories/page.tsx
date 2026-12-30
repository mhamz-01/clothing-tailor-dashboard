import type { CSSProperties } from "react"
import Image from "next/image"
import Link from "next/link"
import { ArrowRight, Settings } from "lucide-react"
import { GarmentIllustration, type GarmentIllustrationKey } from "@/components/tailor-shared/garment-illustrations"
import { cn } from "@/lib/utils"

const CATEGORIES: { en: string; ur: string; href: string; art: GarmentIllustrationKey }[] = [
  { art: "shalwar-kameez", en: "Shalwar Kameez", ur: "شلوار قمیض", href: "/tailor/orders/shalwar-kameez" },
  { art: "waistcoat", en: "Waistcoat", ur: "واسکٹ", href: "/tailor/orders/waistcoat" },
  { art: "pant", en: "Pant", ur: "پینٹ", href: "/tailor/orders/pant" },
  { art: "shirt", en: "Shirt", ur: "شرٹ", href: "/tailor/orders/shirt" },
  { art: "coat", en: "Coat", ur: "کوٹ", href: "/tailor/orders/coat" },
]

const delay = (index: number) => ({ "--anim-delay": `${260 + index * 90}ms` }) as CSSProperties

export default function TailorCategoriesPage() {
  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-linear-160 from-tl-page to-tl-page-end">
      <header className="relative flex shrink-0 items-center gap-4 bg-tl-bar px-5 py-[clamp(0.6rem,2vh,1.1rem)] max-sm:pt-14 sm:px-10">
        <Link
          href="/tailor/settings"
          aria-label="Pricing settings"
          className="fixed top-4 right-28 z-10 flex size-8 items-center justify-center rounded-full border border-tl-on-bar text-white outline-none hover:bg-tl-bar-raised focus-visible:ring-[3px] focus-visible:ring-tl-accent"
        >
          <Settings className="size-4" />
        </Link>

        <div className="anim-fade-in relative size-[clamp(4rem,11vh,6.5rem)] shrink-0">
          <Image
            src="/paradise-tailor-logo-darkbackground.png"
            alt="Paradise Tailor"
            fill
            sizes="104px"
            className="object-contain"
            priority
          />
        </div>

        <div className="anim-fade-down">
          <h1 className="flex flex-wrap items-baseline gap-x-3 text-[clamp(1.5rem,4vh,2.1rem)] leading-tight font-extrabold tracking-tight text-white">
            Categories
            <span className="font-[family-name:var(--font-urdu)] text-[clamp(1rem,2.6vh,1.35rem)] leading-loose font-normal text-tl-gold" dir="rtl">
              اقسام
            </span>
          </h1>
          <p className="text-sm text-tl-on-bar">Choose a garment to start a new order</p>
        </div>
      </header>

      {/* The grid fills whatever height is left, so the page never scrolls:
          two equal rows (3 cards over 2), or one card per row on a phone. */}
      <main className="relative z-0 mx-auto flex min-h-0 w-full max-w-[1360px] flex-1 flex-col px-5 py-[clamp(0.75rem,4vh,2.5rem)]">
        <div className="grid min-h-0 flex-1 grid-rows-5 gap-[clamp(0.6rem,1.8vh,1.1rem)] sm:grid-cols-6 sm:grid-rows-2">
          {CATEGORIES.map((category, index) => {
            const isEnabled = Boolean(category.href)

            const cardClassName = cn(
              "anim-fade-up group flex min-h-0 overflow-hidden rounded-2xl border border-tl-edge bg-tl-panel shadow-[0_3px_10px_rgba(11,75,76,0.14)] outline-none transition-all duration-200 focus-visible:ring-4 focus-visible:ring-tl-accent",
              "sm:col-span-2",
              index >= 3 && "sm:col-span-3",
              isEnabled ? "hover:-translate-y-0.5 hover:border-tl-main hover:shadow-[0_10px_24px_rgba(11,75,76,0.24)]" : "cursor-not-allowed opacity-60"
            )

            const content = (
              <>
                <div className="flex min-w-0 flex-1 flex-col items-start justify-center gap-1 p-[clamp(0.6rem,2.5vh,1.6rem)]">
                  <p className="font-[family-name:var(--font-urdu)] text-[clamp(1.25rem,3.8vh,2.1rem)] leading-loose font-bold whitespace-nowrap text-tl-bar" dir="rtl">
                    {category.ur}
                  </p>
                  <p className="text-[clamp(0.9rem,2.3vh,1.3rem)] leading-tight font-extrabold text-tl-ink">{category.en}</p>
                  <span className="mt-[clamp(0.3rem,1.4vh,0.9rem)] hidden items-center sm:flex gap-1.5 rounded-xl bg-tl-main px-5 py-[clamp(0.35rem,1.1vh,0.65rem)] text-[15px] font-bold text-white transition-colors group-hover:bg-tl-main-hover">
                    {isEnabled ? "Open" : "Soon"}
                    {isEnabled && <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />}
                  </span>
                </div>
                <div className="flex w-[34%] shrink-0 sm:w-[45%] items-center justify-center bg-tl-page p-[clamp(0.5rem,2vh,1.4rem)]">
                  <div className="flex h-16 sm:h-[clamp(3.5rem,18vh,9.5rem)] max-w-full items-center justify-center transition-transform duration-300 group-hover:scale-105">
                    <GarmentIllustration garment={category.art} />
                  </div>
                </div>
              </>
            )

            return category.href ? (
              <Link key={category.en} href={category.href} className={cardClassName} style={delay(index)}>
                {content}
              </Link>
            ) : (
              <div key={category.en} className={cardClassName} aria-disabled="true" style={delay(index)}>
                {content}
              </div>
            )
          })}
        </div>
      </main>
    </div>
  )
}
