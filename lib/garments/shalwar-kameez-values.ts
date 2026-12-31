import { PART_DESIGNS, PART_TYPE_DB_CODES, STYLE_FLAG_DB_CODES } from "@/lib/constants/shalwar-kameez"
import { numberToInput } from "@/lib/utils/number-input"
import type { LatestClientOrder } from "@/types/garment-order"
import type { ShalwarKameezFormState } from "@/types/shalwar-kameez"

type ShalwarKameezMeasurementValues = Pick<ShalwarKameezFormState, "measurements" | "extraNo1" | "extraNo2">
type ShalwarKameezStyleValues = Pick<
  ShalwarKameezFormState,
  "basicChecks" | "styleFlags" | "partDesigns" | "radios" | "buttonTypes" | "bainSize" | "collarSize"
>
// Everything about how the suit is made: no client, dates or amounts.
export type ShalwarKameezValues = ShalwarKameezMeasurementValues & ShalwarKameezStyleValues & Pick<ShalwarKameezFormState, "note">

function measurementValuesFromOrder(data: LatestClientOrder): ShalwarKameezMeasurementValues {
  return {
    measurements: {
      lambai: numberToInput(data.measurements.lambai),
      chaati: numberToInput(data.measurements.chaati),
      bazu: numberToInput(data.measurements.bazu),
      teera: numberToInput(data.measurements.teera),
      collarM: numberToInput(data.measurements.collar),
      kamar: numberToInput(data.measurements.kamar),
      daman: numberToInput(data.measurements.daman),
      shalwarLambai: numberToInput(data.measurements.shalwarLambai),
      pancha: numberToInput(data.measurements.pancha),
    },
    extraNo1: numberToInput(data.extraNo1),
    extraNo2: numberToInput(data.extraNo2),
  }
}

function styleValuesFromOrder(data: LatestClientOrder): ShalwarKameezStyleValues {
  const flagCodes = new Set(data.styleFlagCodes)
  const partByType = new Map(data.partDesigns.map((part) => [part.partType, part]))
  return {
    basicChecks: {
      isLargeButtons: flagCodes.has(STYLE_FLAG_DB_CODES.isLargeButtons),
      shalwarZip: flagCodes.has(STYLE_FLAG_DB_CODES.shalwarZip),
    },
    styleFlags: {
      kafDboty: flagCodes.has(STYLE_FLAG_DB_CODES.kafDboty),
      btnDboty: flagCodes.has(STYLE_FLAG_DB_CODES.btnDboty),
      noLbl: flagCodes.has(STYLE_FLAG_DB_CODES.noLbl),
      kajPatti: flagCodes.has(STYLE_FLAG_DB_CODES.kajPatti),
      fiveBtn: flagCodes.has(STYLE_FLAG_DB_CODES.fiveBtn),
      fancyButton: flagCodes.has(STYLE_FLAG_DB_CODES.fancyButton),
      shoulderDown: flagCodes.has(STYLE_FLAG_DB_CODES.shoulderDown),
      threeSpinBookram: flagCodes.has(STYLE_FLAG_DB_CODES.threeSpinBookram),
      kufDoubleBookram: flagCodes.has(STYLE_FLAG_DB_CODES.kufDoubleBookram),
    },
    partDesigns: PART_DESIGNS.map((definition) => {
      const match = partByType.get(PART_TYPE_DB_CODES[definition.key])
      return {
        ...definition,
        // Stored as text (see PartDesignInput), so fraction/dimension values
        // like "1 1/4" or "4x4 1/2" survive a save-then-refetch intact.
        size1: match?.size1 ?? "",
        size2: match?.size2 ?? "",
        designNo: match?.designNo != null ? String(match.designNo) : "",
      }
    }),
    radios: {
      pocket: data.pocketTypeCode ?? "",
      bain: data.bainGalaTypeCode ?? "",
      collar: data.collarTypeCode ?? "",
      daman: data.damanTypeCode ?? "",
    },
    buttonTypes: data.buttonTypeCodes,
    bainSize: data.bainSize ?? "",
    collarSize: data.collarSize ?? "",
  }
}

export function valuesFromOrder(data: LatestClientOrder): ShalwarKameezValues {
  return { ...measurementValuesFromOrder(data), ...styleValuesFromOrder(data), note: data.note1 ?? "" }
}
