import {
  BAIN_GALA_IMAGES,
  BAIN_GALA_OPTIONS,
  COLLAR_IMAGES,
  COLLAR_OPTIONS,
  DAMAN_IMAGES,
  DAMAN_OPTIONS,
  MEASUREMENTS,
  PART_DESIGN_IMAGES,
  POCKET_IMAGES,
  POCKET_OPTIONS,
  SIZE_FRACTION_LABELS,
  STYLE_FLAG_DB_CODES,
  STYLE_FLAG_IMAGES,
  buttonTypeLabels,
} from "@/lib/constants/shalwar-kameez"
import type { ShalwarKameezValues } from "@/lib/garments/shalwar-kameez-values"
import { formatSizeLabel } from "@/lib/utils/format-size"
import { buildOrderSheetHtml, type OrderSheetData } from "@/lib/utils/order-sheet"
import type { PartDesignKey } from "@/types/shalwar-kameez"

export type ShalwarKameezSheetHeader = Pick<
  OrderSheetData,
  "recordNo" | "clientNo" | "clientName" | "bookDate" | "deliveryDate" | "quantity"
>

// Maps a Shalwar Kameez order (the one on screen, or a past one) onto the
// printed order sheet's slots.
export function buildShalwarKameezSheetHtml(values: ShalwarKameezValues, header: ShalwarKameezSheetHeader): string {
  // Reference design ("Paradise Tailors and Fabrics") has one fixed slot
  // per design choice rather than a free-flowing list of everything
  // selected -- see lib/utils/order-sheet.ts's top comment for the full
  // row-by-row mapping this mirrors. Each helper below builds one
  // OrderSheetDesignItem, or null when there's nothing to show for that
  // slot; buildOrderSheetHtml drops any row whose items are all null.
  // `separator` defaults to " / " -- order-sheet.ts's sizeLines() splits on
  // exactly that to stack size1/size2 as separate lines (Jaib/Kuf/Bazu).
  // Button Patti passes "-" instead so its Length/Width prints as one
  // "12-1 3/4" line rather than stacking (client request) -- sizeLines()
  // only splits on " / ", so a "-"-joined string naturally stays single-line.
  function partDesignItem(key: PartDesignKey, labelUr: string, forcedDesignNo?: string, separator = " / ", reverseSizes = false) {
    const row = values.partDesigns.find((r) => r.key === key)
    if (!row) return null
    const designNo = forcedDesignNo ?? row.designNo
    const image = PART_DESIGN_IMAGES[key].find((option) => option.value === designNo)
    const sizes = [row.size1 && formatSizeLabel(row.size1), row.size2 && formatSizeLabel(row.size2)]
    const sizeText = (reverseSizes ? sizes.reverse() : sizes).filter(Boolean).join(separator) || null
    if (!image && !sizeText) return null
    return { imageSrc: image?.src ?? null, label: labelUr, size: sizeText }
  }

  function flagItem(checked: boolean, label: string, imageSrc: string | null) {
    return checked ? { imageSrc, label, size: null } : null
  }

  const collarSelected = COLLAR_OPTIONS.find((o) => o.value === values.radios.collar)
  const bainSelected = BAIN_GALA_OPTIONS.find((o) => o.value === values.radios.bain)
  // Bain/Gala and Collar each get their own cell on the reference form now
  // (row 1, left/right) -- a client can have both selected at once, so
  // unlike the old single shared slot, neither one displaces the other.
  // Print sheet's size text reuses the exact same Unicode vulgar-fraction
  // glyphs (½ ¼ ¾) as the on-screen size picker (see SIZE_FRACTION_LABELS)
  // -- a proper "1¼" character reads as a professionally-set fraction in
  // any font, rather than order-sheet.ts's own small-font-span fallback
  // (which only kicks in for a value with no glyph mapped, e.g. "1-1").
  // "None" prints nothing at all -- not even a leftover size entered earlier.
  const bainItem = bainSelected && bainSelected.value !== "none"
    ? {
        imageSrc: BAIN_GALA_IMAGES[bainSelected.value] ?? null,
        label: bainSelected.label,
        size: values.bainSize ? (SIZE_FRACTION_LABELS[values.bainSize] ?? values.bainSize) : null,
      }
    : null
  const collarItem = collarSelected && collarSelected.value !== "none"
    ? {
        imageSrc: COLLAR_IMAGES[collarSelected.value] ?? null,
        label: collarSelected.label,
        size: values.collarSize ? (SIZE_FRACTION_LABELS[values.collarSize] ?? values.collarSize) : null,
      }
    : null

  const pocketSelected = POCKET_OPTIONS.find((o) => o.value === values.radios.pocket)
  // Order sheet shows Pockets as image-only -- no size/count digit, no
  // label (client request).
  const pocketsItem = pocketSelected
    ? { imageSrc: POCKET_IMAGES[pocketSelected.value] ?? null, label: pocketSelected.label, size: null }
    : null

  const damanSelected = DAMAN_OPTIONS.find((o) => o.value === values.radios.daman)
  const damanItem = damanSelected
    ? { imageSrc: DAMAN_IMAGES[damanSelected.value] ?? null, label: damanSelected.label, size: null }
    : null

  // "No Jeb" always renders as design 9 (pockets/pocket9.jpg, the client's
  // designated "no pocket" design) regardless of whatever's actually typed
  // in the Jaib row's Design # box -- same override handleSave already
  // applies at save time, mirrored here so the print sheet matches what
  // actually gets saved. Size1/Size2 are left untouched by this override,
  // same as at save time -- only the image changes.
  // Jaib's two size lines print in reverse order (size2 above size1) --
  // client request, same as Kuf below, opposite of Bazu's natural
  // size1-then-size2 stack.
  const jaibItem = partDesignItem("jaib", "جیب", values.styleFlags.noJeb ? "9" : undefined, " / ", true)
  const buttonPattiItem = partDesignItem("buttonPatti", "بٹن پٹی", undefined, "-")
  // Kuf's two size lines print in reverse order (size2 above size1) --
  // client request, same as Jaib above and Bazu below.
  const cuffItem = partDesignItem("kuf", "کف", undefined, " / ", true)
  // Bazu's two size lines print in reverse order (size2 above size1) --
  // client request, same as Jaib/Kuf above.
  const bazuItem = partDesignItem("bazu", "بازو", undefined, " / ", true)

  // Kaj Patti/Large Buttons have no confirmed per-item image beyond
  // STYLE_FLAG_IMAGES -- shown as a label-only slot when checked, same
  // "no image -> just the name" fallback used throughout this sheet.
  const kajPattiItem = flagItem(values.styleFlags.kajPatti, "Kaj Patti", STYLE_FLAG_IMAGES[STYLE_FLAG_DB_CODES.kajPatti] ?? null)
  const largeButtonsDesignItem = flagItem(
    values.basicChecks.isLargeButtons,
    "Large Buttons",
    STYLE_FLAG_IMAGES[STYLE_FLAG_DB_CODES.isLargeButtons] ?? null
  )
  const btnDbotyItem = flagItem(values.styleFlags.btnDboty, "Btn Dboty", STYLE_FLAG_IMAGES[STYLE_FLAG_DB_CODES.btnDboty] ?? null)
  const shalwarZipDesignItem = flagItem(
    values.basicChecks.shalwarZip,
    "Shalwar Zip",
    STYLE_FLAG_IMAGES[STYLE_FLAG_DB_CODES.shalwarZip] ?? null
  )

  return buildOrderSheetHtml({
    ...header,
    measurements: MEASUREMENTS.map((m) => ({ ur: m.ur, value: values.measurements[m.key] })),
    extraNo1: values.extraNo1,
    extraNo2: values.extraNo2,
    bain: bainItem,
    bainIsGolGala: bainSelected?.value === "gol_gala",
    collar: collarItem,
    largeButtons: largeButtonsDesignItem,
    btnDboty: btnDbotyItem,
    buttonPatti: buttonPattiItem,
    fiveBtn: values.styleFlags.fiveBtn,
    pockets: pocketsItem,
    jaib: jaibItem,
    kajPatti: kajPattiItem,
    cuff: cuffItem,
    kafDboty: values.styleFlags.kafDboty,
    shalwarZip: shalwarZipDesignItem,
    bazu: bazuItem,
    silai: buttonTypeLabels(values.buttonTypes),
    daman: damanItem,
    fancyButton: values.styleFlags.fancyButton,
    shoulderDown: values.styleFlags.shoulderDown,
    noLbl: values.styleFlags.noLbl,
    twoJeb: values.styleFlags.twoJeb,
    note: values.note,
  })
}
