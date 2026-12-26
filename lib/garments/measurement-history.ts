import type { PreviousMeasurements } from "@/types/order-history"

// Compared as numbers, so "41" and "41.0" are the same measurement.
export function isMeasurementChanged(previous: string, current: string): boolean {
  if (previous === "" || current === "") return previous !== current
  return Number(previous) !== Number(current)
}

// Names of the measurements that differ between the two sides of a comparison.
export function changedMeasurementNames({ rows }: PreviousMeasurements): string[] {
  return rows.filter((row) => row.boxes.some((box) => isMeasurementChanged(box.previous, box.current))).map((row) => row.ur ?? "Extra")
}
