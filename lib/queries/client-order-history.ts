import { createClient } from "@/lib/supabase/client"
import type { ClientOrderSummary, LatestClientOrder, PartDesignInput, PartType } from "@/types/garment-order"
import type { HistoryGarmentType, HistoryOrder } from "@/types/order-history"

export const CLIENT_ORDERS_LIMIT = 20

const SHELL_COLUMNS =
  "order_id, book_date, delivery_date, quantity, tailoring_amount, cloth_amount, shilling_amt, others_amt, total_amt, advance_amt, balance_amt, clients!inner(client_no, client_name, phone_no)"

const PART_COLUMNS = "part_type, size1, size2, design_no"

// Each garment's 1:1 details row, embedded through its foreign key so the list
// and every order's measurements arrive in one request.
const DETAILS: Record<HistoryGarmentType, string> = {
  kameez_shalwar: `details:shalwar_kameez_details!inner(*, pocket_type:pocket_types(code), bain_gala_type:bain_gala_types(code), collar_type:collar_types(code), daman_type:daman_types(code), button_type:button_types(code), flags:order_style_flags(flag:style_flag_catalog(code)), parts:order_part_designs(${PART_COLUMNS}))`,
  waistcoat: "details:waistcoat_details!inner(*)",
  pant: "details:pant_details!inner(*)",
  coat: "details:coat_details!inner(*)",
  shirt: `details:shirt_details!inner(*, parts:shirt_part_designs(${PART_COLUMNS}))`,
}

interface PartRow {
  part_type: PartType
  size1: string | null
  size2: string | null
  design_no: number | null
}

interface OrderRow {
  order_id: number
  book_date: string
  delivery_date: string
  quantity: number
  tailoring_amount: number
  cloth_amount: number
  shilling_amt: number
  others_amt: number
  total_amt: number
  advance_amt: number
  balance_amt: number
  clients: { client_no: string; client_name: string; phone_no: string }
  details: Record<string, unknown> & { parts?: PartRow[] }
}

type Coded = { code: string } | null

interface ShalwarKameezDetailsRow {
  lambai: number | null
  chaati: number | null
  bazu: number | null
  teera: number | null
  collar: number | null
  kamar: number | null
  daman: number | null
  shalwar_lambai: number | null
  pancha: number | null
  note1: string | null
  note2: string | null
  bain_size: string | null
  collar_size: string | null
  extra_no1: number | null
  extra_no2: number | null
  pocket_type: Coded
  bain_gala_type: Coded
  collar_type: Coded
  daman_type: Coded
  button_type: Coded
  flags: { flag: Coded }[]
}

function toSummary(row: OrderRow): ClientOrderSummary {
  return {
    orderId: row.order_id,
    bookDate: row.book_date,
    deliveryDate: row.delivery_date,
    quantity: row.quantity,
    tailoringAmount: Number(row.tailoring_amount),
    clothAmount: Number(row.cloth_amount),
    shillingAmt: Number(row.shilling_amt),
    othersAmt: Number(row.others_amt),
    totalAmt: Number(row.total_amt),
    advanceAmt: Number(row.advance_amt),
    balanceAmt: Number(row.balance_amt),
  }
}

function toPartDesigns(row: OrderRow): PartDesignInput[] {
  return (row.details.parts ?? []).map((part) => ({
    partType: part.part_type,
    size1: part.size1,
    size2: part.size2,
    designNo: part.design_no,
  }))
}

function toShalwarKameezOrder(row: OrderRow): LatestClientOrder {
  const d = row.details as unknown as ShalwarKameezDetailsRow
  return {
    recordNo: row.order_id,
    bookDate: row.book_date,
    clientName: row.clients.client_name,
    phoneNo: row.clients.phone_no,
    measurements: {
      lambai: d.lambai,
      chaati: d.chaati,
      bazu: d.bazu,
      teera: d.teera,
      collar: d.collar,
      kamar: d.kamar,
      daman: d.daman,
      shalwarLambai: d.shalwar_lambai,
      pancha: d.pancha,
    },
    note1: d.note1,
    note2: d.note2,
    pocketTypeCode: d.pocket_type?.code ?? null,
    bainGalaTypeCode: d.bain_gala_type?.code ?? null,
    collarTypeCode: d.collar_type?.code ?? null,
    damanTypeCode: d.daman_type?.code ?? null,
    buttonTypeCode: d.button_type?.code ?? null,
    bainSize: d.bain_size,
    collarSize: d.collar_size,
    extraNo1: d.extra_no1,
    extraNo2: d.extra_no2,
    styleFlagCodes: d.flags.flatMap(({ flag }) => (flag ? [flag.code] : [])),
    partDesigns: toPartDesigns(row),
  }
}

function toHistoryOrder(row: OrderRow, garmentType: HistoryGarmentType): HistoryOrder {
  const summary = toSummary(row)
  if (garmentType === "kameez_shalwar") return { kind: garmentType, summary, order: toShalwarKameezOrder(row) }
  return {
    kind: garmentType,
    summary,
    order: {
      ...summary,
      clientNo: row.clients.client_no,
      clientName: row.clients.client_name,
      phoneNo: row.clients.phone_no,
      details: row.details,
      partDesigns: toPartDesigns(row),
    },
  }
}

// A client's most recent orders of one garment with full details, newest first.
export async function fetchClientOrders(clientNo: string, garmentType: HistoryGarmentType): Promise<HistoryOrder[]> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from("garment_orders")
    .select(`${SHELL_COLUMNS}, ${DETAILS[garmentType]}`)
    .eq("clients.client_no", clientNo)
    .eq("garment_type", garmentType)
    .order("order_id", { ascending: false })
    .limit(CLIENT_ORDERS_LIMIT)
  if (error) throw new Error(error.message)
  return ((data ?? []) as unknown as OrderRow[]).map((row) => toHistoryOrder(row, garmentType))
}
