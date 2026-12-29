import { useId } from "react"
import { cn } from "@/lib/utils"

// The app's loader: the Paradise Tailor logo sewing itself. A needle stitches both
// lapels in gold, dives into its own place between them, and the thread whips
// through its eye. The timeline is in globals.css ("Brand loader"); with no
// animation (reduced motion) the same markup is simply the finished logo.

// Traced from public/paradise-tailor-logo-*.png, in that image's pixels.
const LAPELS = [
  "M153 140L37 288L58 333L116 343L92 398C98 406 117 433 129 447C141 461 152 471 163 481C174 491 179 497 198 509C217 521 262 544 275 551C268 536 249 497 235 462C221 427 204 380 193 341C182 302 174 264 167 231C160 198 155 155 153 140Z",
  "M426 139L542 289L523 332L464 343L489 398C483 406 463 434 451 448C439 462 427 473 416 483C405 493 402 497 384 508C366 519 318 544 305 551C312 535 334 488 348 453C362 418 376 377 386 341C396 305 404 270 411 236C418 202 424 155 426 139Z",
]
const NEEDLE =
  "M264 158C266 138 276 127 288 127C301 127 309 140 311 161L308 300L301 434L290 536L277 435L268 240ZM270 159L275 240L282 288Q288 304 294 288L302 222L305 159C304 146 272 146 270 159Z"
const THREAD =
  "M245 362C241 360 228 356 222 351C216 346 212 341 209 335C206 329 204 322 204 316C204 310 204 306 206 300C208 294 210 287 214 281C218 275 225 268 232 262C239 256 248 251 258 246C268 241 278 237 290 232C302 227 320 220 330 216C340 212 344 210 352 205C360 200 369 194 375 188C381 182 386 178 390 171C394 164 399 158 402 149C405 140 408 128 408 120C408 112 406 106 404 100C402 94 399 89 395 84C391 79 385 74 378 70C371 66 362 62 352 60C342 58 328 57 316 57C304 57 292 58 282 61C272 64 261 70 254 75C247 80 242 87 240 92C238 97 238 101 239 104C240 107 243 110 248 111C253 112 262 113 270 112C278 111 287 108 294 104C301 100 309 92 313 86C317 80 319 75 319 70C319 65 317 59 314 54C311 49 305 45 299 42C293 39 287 37 277 37C267 37 251 38 241 40C231 42 225 46 219 50C213 54 208 61 207 65C206 69 208 72 212 74C216 76 223 76 230 75C237 74 249 70 256 66C263 62 269 55 272 50C275 45 276 41 275 36C274 31 270 25 266 22C262 19 257 17 252 17C247 17 240 18 234 20C228 22 221 28 218 29"

type Tone = "dark" | "light"

// Lapels and needle take the text colour; the thread is always gold.
function SewingLogo({ className }: { className?: string }) {
  const id = useId()
  return (
    <svg viewBox="0 -40 580 620" fill="none" aria-hidden className={cn("sewing-logo overflow-visible", className)}>
      {LAPELS.map((lapel, side) => (
        <g key={side} className={side === 0 ? "sew-left" : "sew-right"}>
          {/* Uncovers the dashed seam behind the needle. */}
          <mask id={`${id}-${side}`} maskUnits="userSpaceOnUse" x="0" y="0" width="580" height="580">
            <path d={lapel} pathLength={1} className="sew-reveal" stroke="#fff" strokeWidth="20" />
          </mask>
          <path d={lapel} fill="currentColor" opacity="0.1" />
          <path d={lapel} fill="currentColor" className="sew-fill" />
          <g mask={`url(#${id}-${side})`}>
            <path d={lapel} className="sew-seam" stroke="#E0B25C" strokeWidth="7" strokeLinecap="round" strokeDasharray="17 14" />
          </g>
        </g>
      ))}
      {/* Drawn pointing right, the direction offset-path travels in. */}
      <g className="sew-needle">
        <path d={NEEDLE} transform="rotate(-90) translate(-290 -331)" fill="currentColor" fillRule="evenodd" />
      </g>
      <path d={THREAD} pathLength={1} className="sew-thread" stroke="#E0B25C" strokeWidth="6" strokeLinejoin="round" />
    </svg>
  )
}

// Icon-size version (status card): the finished logo, its thread pulled through
// again and again. The full sewing sequence would be unreadable this small.
export function LogoThreadIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="20 0 545 560" fill="none" aria-hidden className={className}>
      <path d={LAPELS.join("")} fill="currentColor" />
      <path d={NEEDLE} fill="currentColor" fillRule="evenodd" />
      <path d={THREAD} stroke="#F2B63C" strokeOpacity="0.3" strokeWidth="16" />
      <path d={THREAD} pathLength={1} className="thread-pull" stroke="#F2B63C" strokeWidth="20" />
    </svg>
  )
}

// The logo standing still, for use as a quiet mark.
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="20 0 545 560" fill="none" aria-hidden className={className}>
      <path d={LAPELS.join("")} fill="currentColor" />
      <path d={NEEDLE} fill="currentColor" fillRule="evenodd" />
      <path d={THREAD} stroke="#C8A96A" strokeWidth="10" />
    </svg>
  )
}

interface BrandLoaderProps {
  label?: string
  // dark: navy page. light: sits on whatever light page it is placed in.
  tone?: Tone
  className?: string
}

export function BrandLoader({ label = "Loading…", tone = "dark", className }: BrandLoaderProps) {
  const isDark = tone === "dark"
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "flex min-h-dvh flex-col items-center justify-center px-6 text-center font-[family-name:var(--font-inter)]",
        isDark ? "bg-[radial-gradient(ellipse_at_50%_42%,#2C4276_0%,#1F2A44_45%,#0F1830_100%)] text-white" : "text-[#1F2A44]",
        className
      )}
    >
      <SewingLogo className="h-[clamp(9rem,30vh,15rem)] w-auto" />
      <p className="mt-6 text-xl font-bold tracking-[0.14em] uppercase">Paradise Tailor</p>
      <span aria-hidden className="status-stitch mt-3 h-[3px] w-40 rounded-full" />
      <p className={cn("mt-3 text-sm font-medium", isDark ? "text-[#B9C0D0]" : "text-[#5B6377]")}>{label}</p>
    </div>
  )
}
