# Measurement sheets: context and order history plan

Date: 2026-12-26. Part 1 describes the code. Part 2 describes how
past orders are opened.

## Part 1: Context

### Two implementations

| | Shalwar Kameez | Waistcoat / Pant / Coat / Shirt |
|---|---|---|
| Route | `app/tailor/orders/shalwar-kameez` | `app/tailor/orders/[garment]` |
| State | `hooks/shalwar-kameez/use-shalwar-kameez-form.ts` | `hooks/garment-order/use-garment-order-form.ts` + `use-client-lookup.ts` |
| Fields and options | `lib/constants/shalwar-kameez.ts` | one definition per garment in `lib/garments/` |
| Print sheet | `lib/utils/order-sheet.ts` | `lib/utils/garment-order-sheet.ts` (Shirt reuses the Shalwar Kameez layout) |

- `components/tailor-shared/` is used by all five sheets.
- Every sheet is a fixed 1610x770 board scaled to the window.
- More detail: `docs/tailor-garments/`.

### How orders are stored

- Save always creates a new record. It never edits an old one.
- Each record has its own row of measurements, options, sizes, flags, part designs
  (Bazu, Kuf, Button Patti, Jaib) and note. A February order does not overwrite a
  December one.
- The client row holds only identity (number, name, phone), no measurements.

### What happens for a returning client

- Client No. or phone lookup fills the sheet from the newest record of that garment.
- Loading any other client blanks the sheet first; only Book Date stays.
- The History button steps through past orders (Part 2).
- An older order can be opened by typing its Record No., except on Shalwar Kameez,
  where that search is not connected.

### Known gaps

1. Typing a different Client No. over a loaded client and pressing Save without
   Enter saves the values on screen under the typed number.
2. Shalwar Kameez can save a tailoring amount of 0 before pricing settings load.
3. Shalwar Kameez accepts an advance larger than the total.
4. Shalwar Kameez has no working Delete or Record No. search.
5. Shalwar Kameez duplicates the client lookup logic in `use-client-lookup.ts`.

### Database

The current code needs the three `20261224...` migrations, and the two `20261228...` ones
(run in order, separately) before Fancy Button or Shoulder Down can be saved on Shalwar
Kameez or Shirt. The three `20261229...` ones (same way) are needed before any Shalwar
Kameez or Shirt order, or the Settings page, can be saved: they add the Urdu Button Types
(silai) and let an order have several. The two `20261231...` ones (same way) are needed
before 3 Spin Bookram or Kuf Double Bookram can be saved on Shalwar Kameez. The repo does not show
whether they have been run on the live database.

## Part 2: Opening past orders

Each order is stored with its own measurements, options, designs and amounts.

- The **History** button in the title bar, beside Record No., slides out a one-line strip with **Previous** (older)
  and **Forward** (newer). It covers the client's last 20 orders of that garment.
- Each step shows that whole order on the sheet exactly as it was saved, dates and
  amounts included. Left/Right arrow keys also step once the strip has focus.
- **Details** on the strip drops down a list of those orders: dates, quantity, all amounts,
  balance and which measurements differ from the latest order. Clicking a row opens it.
- Opening or closing the strip never changes the sheet. It closes when the client changes.
- The **Last Order** field only shows the date of the newest order.
- If the sheet holds unsaved data, it warns first; Cancel keeps the data.
- Saving an opened order never changes it. Save asks "Save this as a new order?" with
  the new Book Date, Record No. and amounts; Print shows the same in its "Print and
  Save" question. The new order gets today's date and a fresh delivery date, unless
  the tailor changed those on the sheet. The old advance is
  left out unless the tailor edits the Advance box; other amounts are saved as they
  stand on the sheet.

The **history icon** in the measurements heading is separate and never changes the sheet:

- It lists past orders by date, naming the measurements that changed on each.
- Picking one opens that order's measurements in a read-only panel beside the live
  ones; boxes that differ from the live value turn amber. It closes with its X, on
  Clear, or when the client changes.

| Piece | File |
|---|---|
| History strip | `components/tailor-shared/order-history-navigator.tsx` |
| History icon and list | `components/tailor-shared/measurement-history-button.tsx` |
| Old measurements panel | `components/tailor-shared/previous-measurements-panel.tsx` |
| Save as new | `components/tailor-shared/save-as-new-dialog.tsx`, `lib/garments/new-order-dates.ts` |
| Warning | `components/tailor-shared/discard-confirm-dialog.tsx` (`open`) |
| Query | `lib/queries/client-order-history.ts`: full details in one request. No migration needed. |
| Loading onto the sheet | `handleOpenOrder` in both form hooks |
| Shalwar Kameez mapping | `lib/garments/shalwar-kameez-values.ts` |

A comparison window and then a Last Order dropdown were built first; both were replaced by
the History strip because they were inconvenient in the shop.
