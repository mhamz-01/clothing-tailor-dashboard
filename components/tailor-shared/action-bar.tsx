interface ActionBarProps {
  onPrintReceipt: () => void
  onSave: () => void
  onClear: () => void
  onPrev: () => void
  onNext: () => void
  // Disabled at the ends of the Prev/Next session history (see
  // use-shalwar-kameez-form.ts's canGoPrev/canGoNext) rather than hidden --
  // keeps the row's layout stable regardless of history length.
  prevDisabled: boolean
  nextDisabled: boolean
  onPrint: () => void
  onExit: () => void
  // Optional: only the Waistcoat/Pant/Coat/Shirt sheets can delete a saved
  // record; omit and no Delete button renders (Shalwar Kameez).
  onDelete?: () => void
  deleteDisabled?: boolean
}

const baseBtn =
  "h-10 shrink-0 cursor-pointer rounded-lg border px-5 text-[16px] font-bold whitespace-nowrap outline-none focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-40"
const outlinedBtn = `${baseBtn} border-tl-main bg-tl-field text-tl-bar hover:bg-tl-tint focus-visible:ring-tl-accent disabled:hover:bg-tl-field`
// The only amber button on the sheet: Save is what every order ends with.
const saveBtn = `${baseBtn} border-tl-accent bg-tl-accent px-7 text-tl-accent-ink hover:border-tl-accent-hover hover:bg-tl-accent-hover focus-visible:ring-tl-main`

// Full-width row below the columns: Print Receipt on the left, the rest centred.
// The equal flex-1 sides keep that group in the middle of the sheet.
export function ActionBar({
  onPrintReceipt,
  onSave,
  onClear,
  onPrev,
  onNext,
  prevDisabled,
  nextDisabled,
  onPrint,
  onExit,
  onDelete,
  deleteDisabled = false,
}: ActionBarProps) {
  return (
    <div className="flex shrink-0 items-center gap-2">
      <div className="flex flex-1">
        <button type="button" onClick={onPrintReceipt} className={`${outlinedBtn} flex items-center gap-1.5`}>
          <svg aria-hidden width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.4">
            <rect x="3" y="8" width="8" height="4" />
            <path d="M4 8V3h6v5M4 3h6" />
          </svg>
          Print Receipt
        </button>
      </div>

      <div className="flex gap-2">
        <button type="button" onClick={onSave} className={saveBtn}>
          Save
        </button>
        <button type="button" onClick={onPrev} disabled={prevDisabled} className={outlinedBtn}>
          Prev
        </button>
        <button type="button" onClick={onNext} disabled={nextDisabled} className={outlinedBtn}>
          Next
        </button>
        <button type="button" onClick={onPrint} className={outlinedBtn}>
          Print
        </button>
        {onDelete && (
          <button type="button" onClick={onDelete} disabled={deleteDisabled} className={outlinedBtn}>
            Delete
          </button>
        )}
        <button type="button" onClick={onExit} className={outlinedBtn}>
          Exit
        </button>
        <button type="button" onClick={onClear} className={outlinedBtn}>
          Clear
        </button>
      </div>

      <div className="flex-1" />
    </div>
  )
}
