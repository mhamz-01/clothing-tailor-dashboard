// A5 receipt HTML for the Shalwar Kameez order form's "Print Receipt"
// button -- deliberately built as a standalone HTML string (own <style>,
// own @page rule) rather than reusing the app's Tailwind-styled markup,
// because @page can't be scoped by a CSS class/selector: if the receipt's
// @page rule lived in the app's own stylesheet, it would also apply to
// the *existing*, unrelated "Print" button (which prints the whole board on
// regular paper) the moment either one printed. Rendering the receipt into
// its own popup window/document keeps the two print flows from ever
// touching each other. The same HTML string is also shown on-screen for
// confirmation via an <iframe srcDoc>, so what's approved is pixel-identical
// to what prints (see ReceiptPreviewDialog).

import { escapeHtml } from "@/lib/utils/html"
import { printHtml } from "@/lib/utils/print-window"

export interface ReceiptData {
  // Kept for the print popup's own window/tab title only -- not shown on the
  // printed receipt body itself (see buildReceiptHtml's <title> below).
  recordNo: string
  clientNo: string
  clientName: string
  bookDate: string // formatted, display-ready (dd/mm/yyyy or "—")
  quantity: string
  deliveryDate: string // formatted, display-ready
  // Optional, for the non-Shalwar-Kameez garment forms: the garment printed under
  // the title, and the caption for the quantity row ("Suit Qty" when omitted).
  garmentLabel?: string
  quantityLabel?: string
  // The Pant sheet has no Others Amt; true (shown) when omitted.
  showOthersAmt?: boolean
  tailoringAmount: string // formatted "Rs 0.00"
  clothAmount: string
  shillingAmt: string
  othersAmt: string
  total: string
  advance: string
  balance: string
}

// `dir="auto"` lets an Urdu name read right to left.
function text(value: string): string {
  return `<span dir="auto">${escapeHtml(value || "—")}</span>`
}

function tile(label: string, value: string, className = ""): string {
  return `<div class="rc-tile ${className}"><div class="rc-label">${escapeHtml(label)}</div><div class="rc-tile-value">${text(value)}</div></div>`
}

function row(label: string, value: string, className = ""): string {
  return `<div class="rc-row ${className}"><span>${escapeHtml(label)}</span><span class="rc-value">${text(value)}</span></div>`
}

const LOGO_PATH = "/paradise-tailor-logo-lightbackground.png"

// The receipt is eventually printed from a `blob:` URL popup (see
// printReceiptHtml) whose document has no real path to resolve a plain
// "/logo.png" reference against -- the browser silently never even
// requests it (no failed network request, just a permanently blank <img>).
// A same-origin absolute URL resolves correctly there, so build one from
// the current page's origin rather than leaving the path relative. Falls
// back to the bare path if `window` isn't available (e.g. any future
// non-browser use of this pure builder) rather than throwing.
function resolveAssetUrl(path: string): string {
  return typeof window === "undefined" ? path : `${window.location.origin}${path}`
}

// A5 portrait, the same paper as the order sheets.
export const RECEIPT_WIDTH_MM = 148
export const RECEIPT_HEIGHT_MM = 210

// Every class is prefixed `rc-` because printing both puts these styles in the same
// document as the order sheet's (see buildSheetWithReceiptHtml).
const RECEIPT_CSS = `
  /* Black and white only: greys print as dots on a mono printer. Browsers drop
     the Balance bar's fill when printing unless told otherwise.
     1mm short of the page, so rounding can't push out a blank second page. The
     padding keeps the card clear of the edge most printers can't reach. */
  .receipt {
    width: ${RECEIPT_WIDTH_MM}mm;
    height: ${RECEIPT_HEIGHT_MM - 1}mm;
    padding: 7mm;
    overflow: hidden;
    background: #fff;
    color: #000;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
    font-family: Inter, "Segoe UI", Tahoma, Arial, sans-serif;
    font-size: 15px;
    line-height: 1.35;
  }
  .rc-card { height: 100%; display: flex; flex-direction: column; border: 1.5px solid #000; border-radius: 4mm; overflow: hidden; }
  .rc-label { font-size: 10.5px; font-weight: 600; letter-spacing: 0.09em; text-transform: uppercase; }

  .rc-header { position: relative; display: flex; align-items: center; gap: 4mm; padding: 6.5mm 7mm; border-bottom: 1.5px solid #000; }
  /* Running stitch just inside the header. */
  .rc-header::after { content: ""; position: absolute; inset: 2mm; border: 1.5px dashed #000; border-radius: 2.5mm; }
  .rc-header img { width: 19mm; height: 19mm; object-fit: contain; }
  .rc-brand-name { flex: 1; font-family: Georgia, "Times New Roman", serif; font-size: 27px; font-weight: bold; line-height: 1.1; }
  .rc-doc { text-align: right; }
  .rc-doc-title { font-size: 16px; font-weight: 700; letter-spacing: 0.16em; margin-right: -0.16em; text-transform: uppercase; }
  .rc-doc-garment { font-size: 13px; margin-top: 0.5mm; }

  .rc-body { flex: 1; display: flex; flex-direction: column; padding: 6mm 7mm 4mm; }
  .rc-client { display: flex; justify-content: space-between; align-items: flex-end; gap: 6mm; }
  .rc-client-name { font-size: 21px; font-weight: 700; line-height: 1.25; overflow-wrap: anywhere; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; }
  .rc-client-no { flex: none; text-align: right; }
  .rc-client-no div:last-child { font-size: 21px; font-weight: 700; line-height: 1.25; }

  .rc-tiles { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 3mm; margin: 5mm 0; }
  .rc-tile { padding: 2.4mm 3mm; border: 1px solid #000; border-radius: 2mm; }
  .rc-tile-value { margin-top: 0.6mm; font-size: 16px; font-weight: 700; font-variant-numeric: tabular-nums; }
  .rc-tile.rc-accent { box-shadow: inset 0 0 0 1.5px #000; }

  .rc-row { display: flex; justify-content: space-between; align-items: baseline; gap: 6mm; padding: 1.9mm 1mm; }
  .rc-row .rc-value { font-weight: 600; text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; }
  .rc-row.rc-head { padding: 0 1mm 1.6mm; border-bottom: 2px solid #000; }
  .rc-item { border-bottom: 1px dotted #000; }
  .rc-row.rc-total { padding-top: 3mm; font-size: 17px; font-weight: 700; }
  .rc-row.rc-total .rc-value { font-weight: 700; }
  .rc-row.rc-balance { align-items: center; margin-top: 2mm; padding: 3mm 4mm; border-radius: 2mm; background: #000; color: #fff; font-size: 20px; font-weight: 700; }
  .rc-row.rc-balance .rc-value { font-weight: 700; }

  .rc-footer { margin-top: auto; padding-top: 3mm; text-align: center; }
  .rc-thanks { font-family: Georgia, "Times New Roman", serif; font-size: 16px; font-style: italic; }
  .rc-dev-credit { font-size: 10px; margin-top: 1mm; }
`

function receiptMarkup(data: ReceiptData): string {
  return `<div class="receipt">
  <div class="rc-card">
    <div class="rc-header">
      <img src="${resolveAssetUrl(LOGO_PATH)}" alt="" />
      <div class="rc-brand-name">Paradise Tailor</div>
      <div class="rc-doc">
        <div class="rc-doc-title">Receipt</div>
        ${data.garmentLabel ? `<div class="rc-doc-garment">${escapeHtml(data.garmentLabel)}</div>` : ""}
      </div>
    </div>
    <div class="rc-body">
      <div class="rc-client">
        <div>
          <div class="rc-label">Name</div>
          <div class="rc-client-name">${text(data.clientName)}</div>
        </div>
        <div class="rc-client-no">
          <div class="rc-label">Client No</div>
          <div>${text(data.clientNo)}</div>
        </div>
      </div>
      <div class="rc-tiles">
        ${tile("Book Date", data.bookDate)}
        ${tile("Delivery Date", data.deliveryDate, "rc-accent")}
        ${tile(data.quantityLabel ?? "Suit Qty", data.quantity)}
      </div>
      <div class="rc-row rc-head rc-label"><span>Details</span><span>Amount</span></div>
      ${row("Tailoring Amt", data.tailoringAmount, "rc-item")}
      ${row("Cloth Amount", data.clothAmount, "rc-item")}
      ${row("Shiling Amt", data.shillingAmt, "rc-item")}
      ${data.showOthersAmt === false ? "" : row("Others Amt", data.othersAmt, "rc-item")}
      ${row("Total", data.total, "rc-total")}
      ${row("Advance", data.advance)}
      ${row("Balance", data.balance, "rc-balance")}
      <div class="rc-footer">
        <div class="rc-thanks">Thank you!</div>
        <div class="rc-dev-credit">Developed by IntellectualHut &middot; 0304-9024972</div>
      </div>
    </div>
  </div>
  </div>`
}

export function buildReceiptHtml(data: ReceiptData): string {
  return `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<title>Receipt${data.recordNo ? " " + data.recordNo : ""}</title>
<style>
  @page { size: ${RECEIPT_WIDTH_MM}mm ${RECEIPT_HEIGHT_MM}mm; margin: 0; }
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; background: #fff; }
${RECEIPT_CSS}</style>
</head>
<body>
${receiptMarkup(data)}
</body>
</html>`
}

// The order sheet with the receipt as its second page, so both go to the
// printer as one job. The sheet's 6mm page margins apply to the receipt too,
// so its own size and padding shrink by that much and it looks the same.
export function buildSheetWithReceiptHtml(sheetHtml: string, data: ReceiptData): string {
  const css = `<style>${RECEIPT_CSS}
  .receipt { width: ${RECEIPT_WIDTH_MM - 12}mm; height: ${RECEIPT_HEIGHT_MM - 13}mm; padding: 1mm; break-before: page; }
</style>`
  return sheetHtml.replace("</head>", () => `${css}</head>`).replace("</body>", () => `${receiptMarkup(data)}</body>`)
}

// Opens the receipt in its own popup so its @page rule governs that print
// job in isolation. See lib/utils/print-window.ts -- printing waits for the
// logo to load and decode inside the popup before the dialog opens.
export function printReceiptHtml(html: string): Promise<void> {
  return printHtml(html)
}
