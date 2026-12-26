import { addDaysToDateInputValue, todayDateInputValue } from "@/lib/utils/date"
import type { OpenedOrder, OrderDates } from "@/types/order-history"

// Dates to file the sheet under. An opened old order is saved as a new one, so
// its old dates give way to today and a fresh delivery date - except a date the
// tailor changed on the sheet, which is kept.
export function datesForSave(opened: OpenedOrder | null, sheet: OrderDates, turnaroundDays: number | null): OrderDates {
  if (!opened) return sheet
  const bookDate = sheet.bookDate !== opened.bookDate ? sheet.bookDate : todayDateInputValue()
  if (sheet.deliveryDate !== opened.deliveryDate || !bookDate) return { bookDate, deliveryDate: sheet.deliveryDate }
  return { bookDate, deliveryDate: turnaroundDays === null ? bookDate : addDaysToDateInputValue(bookDate, turnaroundDays) }
}
