// Field styling and formats shared by every tailor-module order form
// (Shalwar Kameez, Waistcoat, Pant, Coat, Shirt).

// Shared field styling: pale mint boxes with a teal border, and an amber ring on
// the one being typed in so the tailor never loses their place. Colours are the
// tl-* palette in app/globals.css. Text bumped up from the spec's 12px/normal to 13px/medium
// (client request) for readability, since older users read this form.
export const FIELD_CLASS =
  "rounded-[5px] border-tl-line bg-tl-field px-[6px] py-0 text-[13px] font-medium text-tl-ink placeholder:text-tl-soft focus-visible:border-tl-main focus-visible:ring-[3px] focus-visible:ring-tl-accent"

// Hides the browser's up/down spin-button counter on type="number" inputs
// (measurements, Tailoring/Cloth/Shiling/Others Amt) -- these are entered by
// tapping digits, not by clicking through a counter, and the arrows were
// eating into the field's already-tight width.
export const NO_SPINNER_CLASS =
  "[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"

// Client No is a fixed alphabet-number format (e.g. "A-1", "B-23") — the
// tailor picks the letter and number, but the shape itself is not editable.
export const CLIENT_NO_PATTERN = /^[A-Za-z]-\d+$/
