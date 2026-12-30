// Visual marks for the native (screen-reader-only) radio / checkbox inputs.
// A round mark means "pick one", a square mark with a tick means "pick any":
// the shapes alone tell the tailor how a group behaves. Both read the state of
// the closest `peer` input, so the real input still owns focus and keyboard.
// A chosen option is a solid teal block, so the choices show at a glance.

export const CHOICE_LABEL_CLASS =
  "group relative flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border-[1.5px] border-tl-edge px-1.5 py-1 text-[14px] font-bold whitespace-nowrap text-tl-ink transition-colors hover:bg-tl-tint has-[:checked]:border-tl-main has-[:checked]:bg-tl-main has-[:checked]:text-white has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-1 has-[:focus-visible]:outline-tl-accent"

export function RadioMark() {
  return (
    <span
      aria-hidden
      className="size-[18px] shrink-0 rounded-full border-2 border-tl-line bg-tl-field transition-all group-hover:border-tl-main peer-checked:border-white peer-checked:bg-tl-main peer-checked:shadow-[inset_0_0_0_3px_white]"
    />
  )
}

export function CheckMark() {
  return (
    <span
      aria-hidden
      className="relative size-[18px] shrink-0 rounded-[4px] border-2 border-tl-line bg-tl-field transition-all group-hover:border-tl-main peer-checked:border-white peer-checked:bg-white"
    >
      <svg viewBox="0 0 14 14" className="absolute inset-0 hidden size-full p-[1px] text-tl-main group-has-[:checked]:block" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 7.5l2.7 2.7L11 4.5" />
      </svg>
    </span>
  )
}
