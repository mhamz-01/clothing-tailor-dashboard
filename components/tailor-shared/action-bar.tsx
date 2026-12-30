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

// Full-width row below the columns, grouped by job: finish the order, move between
// clients, then the ones that lose work (Clear, Delete, Exit) kept away from Save.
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
    <div className="flex shrink-0 items-center justify-center gap-10">
      <div className="flex gap-2">
        <button type="button" onClick={onSave} className={saveBtn}>
          Save
        </button>
        <button type="button" onClick={onPrint} className={outlinedBtn}>
          Print
        </button>
        <button type="button" onClick={onPrintReceipt} className={outlinedBtn}>
          Print Receipt
        </button>
      </div>

      <div className="flex gap-2">
        <button type="button" onClick={onPrev} disabled={prevDisabled} className={outlinedBtn}>
          Prev
        </button>
        <button type="button" onClick={onNext} disabled={nextDisabled} className={outlinedBtn}>
          Next
        </button>
      </div>

      <div className="flex gap-2">
        <button type="button" onClick={onClear} className={outlinedBtn}>
          Clear
        </button>
        {onDelete && (
          <button type="button" onClick={onDelete} disabled={deleteDisabled} className={outlinedBtn}>
            Delete
          </button>
        )}
        <button type="button" onClick={onExit} className={outlinedBtn}>
          Exit
        </button>
      </div>
    </div>
  )
}
