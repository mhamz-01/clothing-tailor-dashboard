import { createClient } from "@/lib/supabase/client"
import type {
  ButtonTypePriceRow,
  CatalogOptions,
  CatalogRow,
  ClientOrderSummary,
  ClientRow,
  ClientSearchQuery,
  ClientSuggestionField,
  CreateShalwarKameezOrderInput,
  DesignCatalogRow,
  LatestClientOrder,
  OrderPricingSettings,
  PartType,
} from "@/types/garment-order"

// RLS is disabled on all garment-order tables (see
// 20260714000000_fix_garment_orders_keys_and_access.sql -- this app has no
// Supabase Auth session to satisfy `authenticated` policies), so the plain
// anon-key browser client works directly here, same as lib/queries/tailors.ts.

function toCatalogRows(rows: { id: number; code: string; image_path: string | null }[]): CatalogRow[] {
  return rows.map((row) => ({ id: row.id, code: row.code, imagePath: row.image_path }))
}

export async function fetchCatalogOptions(): Promise<CatalogOptions> {
  const supabase = createClient()
  const [pocket, bain, collar, daman, button, flags] = await Promise.all([
    supabase.from("pocket_types").select("id, code, image_path"),
    supabase.from("bain_gala_types").select("id, code, image_path"),
    supabase.from("collar_types").select("id, code, image_path"),
    supabase.from("daman_types").select("id, code, image_path"),
    supabase.from("button_types").select("id, code, image_path"),
    supabase.from("style_flag_catalog").select("id, code, image_path"),
  ])

  for (const result of [pocket, bain, collar, daman, button, flags]) {
    if (result.error) throw new Error(result.error.message)
  }

  return {
    pocketTypes: toCatalogRows(pocket.data ?? []),
    bainGalaTypes: toCatalogRows(bain.data ?? []),
    collarTypes: toCatalogRows(collar.data ?? []),
    damanTypes: toCatalogRows(daman.data ?? []),
    buttonTypes: toCatalogRows(button.data ?? []),
    styleFlags: toCatalogRows(flags.data ?? []),
  }
}

// Settings page (gear icon on /tailor/categories) reads/writes these two --
// button_types.price and the order_pricing_settings singleton row (see
// 20260716020000_add_pricing_settings.sql). The Shalwar Kameez order form
// reads them too, to compute Tailoring Amt and default Delivery Date (see
// use-shalwar-kameez-form.ts).
export async function fetchButtonTypePrices(): Promise<ButtonTypePriceRow[]> {
  const supabase = createClient()
  const { data, error } = await supabase.from("button_types").select("code, price")
  if (error) throw new Error(error.message)
  return (data ?? []).map((row) => ({ code: row.code, price: Number(row.price) }))
}

// Upserts by `code` (unique) -- only touches the price column per row, same
// as every other button_types column stays whatever it already was.
export async function updateButtonTypePrices(prices: ButtonTypePriceRow[]): Promise<void> {
  const supabase = createClient()
  const { error } = await supabase.from("button_types").upsert(prices, { onConflict: "code" })
  if (error) throw new Error(error.message)
}

export async function fetchOrderPricingSettings(): Promise<OrderPricingSettings> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from("order_pricing_settings")
    .select("*")
    .eq("id", 1)
    .single()
  if (error) throw new Error(error.message)
  return {
    baseTailoringAmount: Number(data.base_tailoring_amount),
    deliveryTurnaroundDays: data.delivery_turnaround_days,
    // `select("*")` + `?? 0` so the order form keeps working before
    // 20260717000000_add_default_amounts_to_pricing_settings.sql is applied.
    defaultClothAmount: Number(data.default_cloth_amount ?? 0),
    defaultShillingAmount: Number(data.default_shilling_amount ?? 0),
    defaultOthersAmount: Number(data.default_others_amount ?? 0),
  }
}

export async function updateOrderPricingSettings(settings: OrderPricingSettings): Promise<void> {
  const supabase = createClient()
  const { error } = await supabase
    .from("order_pricing_settings")
    .update({
      base_tailoring_amount: settings.baseTailoringAmount,
      delivery_turnaround_days: settings.deliveryTurnaroundDays,
      default_cloth_amount: settings.defaultClothAmount,
      default_shilling_amount: settings.defaultShillingAmount,
      default_others_amount: settings.defaultOthersAmount,
    })
    .eq("id", 1)
  if (error) throw new Error(error.message)
}

export async function fetchDesignCatalog(partType: PartType): Promise<DesignCatalogRow[]> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from("design_catalog")
    .select("design_no, image_path")
    .eq("part_type", partType)
    .order("design_no", { ascending: true })
  if (error) throw new Error(error.message)
  return (data ?? []).map((row) => ({ designNo: row.design_no, imagePath: row.image_path }))
}

type ClientTableRow = { client_id: number; client_no: string; client_name: string; phone_no: string; order_type: string }

function toClientRow(row: ClientTableRow): ClientRow {
  return {
    clientId: row.client_id,
    clientNo: row.client_no,
    clientName: row.client_name,
    phoneNo: row.phone_no,
    orderType: row.order_type,
  }
}

export async function searchClients(query: ClientSearchQuery): Promise<ClientRow[]> {
  const supabase = createClient()
  let request = supabase.from("clients").select("client_id, client_no, client_name, phone_no, order_type")

  if (query.clientNo) request = request.eq("client_no", query.clientNo)
  if (query.clientName) request = request.ilike("client_name", `%${query.clientName}%`)
  if (query.phoneNo) request = request.eq("phone_no", query.phoneNo)

  const { data, error } = await request
  if (error) throw new Error(error.message)
  return (data ?? []).map(toClientRow)
}

const CLIENT_SUGGESTION_LIMIT = 20

// As-you-type suggestions for the client strip; the text can match anywhere.
export async function suggestClients(field: ClientSuggestionField, text: string, signal: AbortSignal): Promise<ClientRow[]> {
  const supabase = createClient()
  const column = field === "clientName" ? "client_name" : "phone_no"
  // Typed % and _ are literal characters, not ilike wildcards.
  const literal = text.replace(/[\\%_]/g, "\\$&")

  const { data, error } = await supabase
    .from("clients")
    .select("client_id, client_no, client_name, phone_no, order_type")
    .ilike(column, `%${literal}%`)
    .order(column)
    .limit(CLIENT_SUGGESTION_LIMIT)
    .abortSignal(signal)
  if (error) throw new Error(error.message)
  return (data ?? []).map(toClientRow)
}

const CLIENT_ORDERS_LIMIT = 10

// A client's most recent orders of one garment, newest first. `garmentType` is
// the garment_type_enum value ("kameez_shalwar", "waistcoat", "pant", ...).
export async function fetchClientOrders(clientNo: string, garmentType: string): Promise<ClientOrderSummary[]> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from("garment_orders")
    .select(
      "order_id, book_date, delivery_date, quantity, tailoring_amount, cloth_amount, shilling_amt, others_amt, total_amt, advance_amt, balance_amt, clients!inner(client_no)"
    )
    .eq("clients.client_no", clientNo)
    .eq("garment_type", garmentType)
    .order("created_at", { ascending: false })
    .order("order_id", { ascending: false })
    .limit(CLIENT_ORDERS_LIMIT)
  if (error) throw new Error(error.message)
  return (data ?? []).map((row) => ({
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
  }))
}

// Advisory duplicate check for the Add Client modal -- OR's whichever fields
// are filled in (unlike searchClients' AND, which is for exact lookups) so a
// tailor gets warned if any one of Client No, Name, or Phone already matches
// someone on file. Exact match only (ilike with no wildcards is still
// case-insensitive) -- the caller only runs this once a field is complete,
// not on every keystroke, so a partial substring match would be misleading
// (e.g. "Ali" mid-type matching "Alia", "Khalid", etc.).
export async function findMatchingClients(query: ClientSearchQuery): Promise<ClientRow[]> {
  const supabase = createClient()
  const escape = (value: string) => value.replace(/[,()]/g, "")
  const filters: string[] = []
  if (query.clientNo) filters.push(`client_no.eq.${escape(query.clientNo)}`)
  if (query.clientName) filters.push(`client_name.ilike.${escape(query.clientName)}`)
  if (query.phoneNo) filters.push(`phone_no.eq.${escape(query.phoneNo)}`)
  if (filters.length === 0) return []

  const { data, error } = await supabase
    .from("clients")
    .select("client_id, client_no, client_name, phone_no, order_type")
    .or(filters.join(","))
    .limit(10)
  if (error) throw new Error(error.message)
  return (data ?? []).map(toClientRow)
}

// Inserts a brand-new clients row immediately from the Add Client modal's own
// Save button (see add-client-modal.tsx handleSave) -- previously a client
// added there was only ever a Client No/Name/Phone handoff to the main sheet,
// with the actual clients-table row not written until the whole order got
// saved later (create_shalwar_kameez_order's own upsert). That meant a client
// added here but never followed by a saved order never made it into the
// clients table at all. order_type is fixed to 'kameez_shalwar' since this
// modal only exists inside the Shalwar Kameez form -- same fixed value
// create_shalwar_kameez_order's own caller already passes (see
// use-shalwar-kameez-form.ts). handleSave already re-checks Client No/Phone
// for a clash immediately before calling this, so a unique-constraint error
// here should only ever mean a race with another tailor saving the same
// values in between.
export async function addClient(client: {
  clientNo: string
  clientName: string
  phoneNo: string
  // Garment form the client is being added from; Shalwar Kameez when omitted.
  orderType?: string
}): Promise<void> {
  const supabase = createClient()
  const { error } = await supabase.from("clients").insert({
    client_no: client.clientNo,
    client_name: client.clientName,
    phone_no: client.phoneNo,
    order_type: client.orderType ?? "kameez_shalwar",
  })
  if (error) throw new Error(error.message)
}

// garment_orders.client_id is on delete cascade (see
// 20260716000000_cascade_delete_client_orders.sql), which cascades further
// down to shalwar_kameez_details/order_part_designs/order_style_flags -- so
// this removes the client's entire order history, not just the clients row.
export async function deleteClient(clientId: number): Promise<void> {
  const supabase = createClient()
  // .select() forces Postgrest to return the deleted row(s) -- without it, a
  // delete blocked by RLS (or a client_id that no longer exists) still comes
  // back with no error and 0 rows affected, which reads as success unless
  // checked for explicitly. Confirming a row actually came back is the only
  // way to tell "deleted" from "silently did nothing" apart.
  const { data, error } = await supabase.from("clients").delete().eq("client_id", clientId).select("client_id")
  if (error) throw new Error(error.message)
  if (!data || data.length === 0) {
    throw new Error("Client could not be deleted — they may already be removed, or you may not have permission.")
  }
}

// record_counter (see tailor-schema-supabase.md §8) increments by trigger on
// every garment_orders insert, so total_records + 1 is the next Record No.
export async function fetchNextRecordNo(): Promise<number> {
  const supabase = createClient()
  const { data, error } = await supabase.from("record_counter").select("total_records").eq("id", 1).single()
  if (error) throw new Error(error.message)
  return (data?.total_records ?? 0) + 1
}

// Lowest unused number for the letter (A-1, A-2, A-30 taken -> 3). The database
// walks its (letter, number) index and stops at the first gap - see
// 20261224000000_next_client_number_first_gap.sql.
export async function fetchNextClientNumber(letter: string): Promise<number> {
  const supabase = createClient()
  const { data, error } = await supabase.rpc("next_client_number", { p_letter: letter })
  if (error) throw new Error(error.message)
  return data as number
}

// fetch_latest_order_for_client (see
// 20260715010000_add_fetch_latest_order_for_client.sql) joins client + most
// recent garment_orders/shalwar_kameez_details/style-flags/part-designs
// server-side in one round trip -- returns null if the client has no order on
// file yet. Used to prefill the whole form when a tailor types a returning
// client's Client No. directly (see use-shalwar-kameez-form.ts).
export async function fetchLatestOrderForClient(clientNo: string): Promise<LatestClientOrder | null> {
  const supabase = createClient()
  const { data, error } = await supabase.rpc("fetch_latest_order_for_client", { p_client_no: clientNo })
  if (error) throw new Error(error.message)
  if (!data) return null

  const row = data as {
    order_id: number
    book_date: string
    client_name: string
    phone_no: string
    measurements: {
      lambai: number | null
      chaati: number | null
      bazu: number | null
      teera: number | null
      collar: number | null
      kamar: number | null
      daman: number | null
      shalwar_lambai: number | null
      pancha: number | null
    }
    note1: string | null
    note2: string | null
    pocket_type_code: string | null
    bain_gala_type_code: string | null
    collar_type_code: string | null
    daman_type_code: string | null
    button_type_code: string | null
    bain_size: string | null
    collar_size: string | null
    extra_no1: number | null
    extra_no2: number | null
    style_flag_codes: string[]
    part_designs: { part_type: PartType; size1: string | null; size2: string | null; design_no: number | null }[]
  }

  return {
    recordNo: row.order_id,
    bookDate: row.book_date,
    clientName: row.client_name,
    phoneNo: row.phone_no,
    measurements: {
      lambai: row.measurements.lambai,
      chaati: row.measurements.chaati,
      bazu: row.measurements.bazu,
      teera: row.measurements.teera,
      collar: row.measurements.collar,
      kamar: row.measurements.kamar,
      daman: row.measurements.daman,
      shalwarLambai: row.measurements.shalwar_lambai,
      pancha: row.measurements.pancha,
    },
    note1: row.note1,
    note2: row.note2,
    pocketTypeCode: row.pocket_type_code,
    bainGalaTypeCode: row.bain_gala_type_code,
    collarTypeCode: row.collar_type_code,
    damanTypeCode: row.daman_type_code,
    buttonTypeCode: row.button_type_code,
    bainSize: row.bain_size,
    collarSize: row.collar_size,
    extraNo1: row.extra_no1,
    extraNo2: row.extra_no2,
    styleFlagCodes: row.style_flag_codes ?? [],
    partDesigns: (row.part_designs ?? []).map((part) => ({
      partType: part.part_type,
      size1: part.size1,
      size2: part.size2,
      designNo: part.design_no,
    })),
  }
}

export async function createShalwarKameezOrder(input: CreateShalwarKameezOrderInput): Promise<number> {
  const supabase = createClient()
  const { data, error } = await supabase.rpc("create_shalwar_kameez_order", {
    p_client_no: input.clientNo,
    p_client_name: input.clientName,
    p_phone_no: input.phoneNo,
    p_order_type: input.orderType,
    p_quantity: input.quantity,
    p_book_date: input.bookDate,
    p_delivery_date: input.deliveryDate,
    p_tailoring_amount: input.tailoringAmount,
    p_cloth_amount: input.clothAmount,
    p_shilling_amt: input.shillingAmt,
    p_others_amt: input.othersAmt,
    p_advance_amt: input.advanceAmt,
    p_measurements: {
      lambai: input.measurements.lambai,
      chaati: input.measurements.chaati,
      bazu: input.measurements.bazu,
      teera: input.measurements.teera,
      collar: input.measurements.collar,
      kamar: input.measurements.kamar,
      daman: input.measurements.daman,
      shalwar_lambai: input.measurements.shalwarLambai,
      pancha: input.measurements.pancha,
    },
    p_note1: input.note1,
    p_note2: input.note2,
    p_pocket_type_code: input.pocketTypeCode,
    p_bain_gala_type_code: input.bainGalaTypeCode,
    p_collar_type_code: input.collarTypeCode,
    p_daman_type_code: input.damanTypeCode,
    p_button_type_code: input.buttonTypeCode,
    p_bain_size: input.bainSize,
    p_collar_size: input.collarSize,
    p_extra_no1: input.extraNo1,
    p_extra_no2: input.extraNo2,
    p_style_flag_codes: input.styleFlagCodes,
    p_part_designs: input.partDesigns.map((part) => ({
      part_type: part.partType,
      size1: part.size1,
      size2: part.size2,
      design_no: part.designNo,
    })),
  })
  if (error) throw new Error(error.message)
  return data as number
}
