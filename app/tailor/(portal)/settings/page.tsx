"use client"

import { useState, type FormEvent, type ReactNode } from "react"
import { PasswordGate } from "@/components/tailor-auth/password-gate"
import { Button } from "@/components/ui/button"
import { BackButton } from "@/components/tailor-shared/back-button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useGarmentBasePrices, useUpdateGarmentBasePrices } from "@/hooks/garment-order/use-garment-base-prices"
import { useButtonPrices } from "@/hooks/shalwar-kameez/use-button-prices"
import { usePricingSettings } from "@/hooks/shalwar-kameez/use-pricing-settings"
import { useUpdateButtonPrices, useUpdatePricingSettings } from "@/hooks/shalwar-kameez/use-pricing-settings-mutations"
import { BUTTON_TYPE_OPTIONS } from "@/lib/constants/shalwar-kameez"
import { GARMENT_KEYS, GARMENTS } from "@/lib/garments/registry"
import { cn } from "@/lib/utils"
import type { GarmentBasePrices } from "@/types/garment-form"
import type { ButtonTypePriceRow, OrderPricingSettings } from "@/types/garment-order"

// Reached via the gear icon on /tailor/categories. Configures the values the
// Shalwar Kameez order form reads to compute Tailoring Amt ((base + selected
// button's price) * Suit Qty, read-only there) and to default Delivery Date
// to Book Date + turnaround days (still hand-editable per order). Cloth /
// Shilling / Others Amt are tailor-entered on the order form; the defaults
// here only apply when one of those boxes is left blank. See order_pricing_settings / button_types.price
// (20260716020000_add_pricing_settings.sql) and use-shalwar-kameez-form.ts.
export default function TailorSettingsPage() {
  return (
    <PasswordGate title="Settings">
      <PricingSettings />
    </PasswordGate>
  )
}

function PricingSettings() {
  const buttonPrices = useButtonPrices()
  const pricingSettings = usePricingSettings()
  const garmentPrices = useGarmentBasePrices()
  const isLoading = buttonPrices.isLoading || pricingSettings.isLoading || garmentPrices.isLoading || !pricingSettings.data || !garmentPrices.data

  if (isLoading) return <SettingsSkeleton />

  return <SettingsForm buttonPrices={buttonPrices.pricesByCode} pricingSettings={pricingSettings.data!} garmentPrices={garmentPrices.data!} />
}

// Everything fits one desktop screen: three cards under a header that holds Back
// and Save. `pr-28` leaves room for the fixed Logout button until the window is wide enough.
function SettingsHeader({ children }: { children?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-center gap-x-4 gap-y-3 pr-28 min-[1370px]:pr-0">
      <BackButton href="/tailor/categories" />
      <h1 className="flex flex-wrap items-baseline gap-x-3 text-xl font-bold text-[#1F2A44]">
        Pricing Settings
        <span dir="rtl" className="font-[family-name:var(--font-naskh)] text-base font-semibold text-[#5B6377]">قیمتوں کی ترتیبات</span>
      </h1>
      <div className="ml-auto flex items-center gap-3">{children}</div>
    </header>
  )
}

const PAGE = "mx-auto flex min-h-dvh max-w-6xl flex-col gap-5 px-4 py-4 sm:px-6"
const CARDS = "grid items-stretch gap-4 lg:grid-cols-2"

function SettingsSkeleton() {
  return (
    <div className={PAGE} role="status" aria-label="Loading settings">
      <SettingsHeader />
      <div className={CARDS}>
        {["h-52", "h-52 lg:row-span-2 lg:h-auto", "h-52"].map((size, i) => (
          <div key={i} className={cn("sk rounded-xl", size)} />
        ))}
      </div>
    </div>
  )
}

function SettingsCard({ title, hint, className, children }: { title: string; hint: string; className?: string; children: ReactNode }) {
  return (
    <section className={cn("rounded-xl border border-[#DDD8CC] bg-white p-5 shadow-sm", className)}>
      <h2 className="text-base font-bold text-[#1F2A44]">{title}</h2>
      <p className="mt-0.5 mb-4 text-[13px] text-[#5B6377]">{hint}</p>
      {children}
    </section>
  )
}

interface NumberFieldProps {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  unit?: string
  urdu?: boolean
}

function NumberField({ id, label, value, onChange, unit = "Rs", urdu = false }: NumberFieldProps) {
  return (
    <div className="flex flex-col gap-1">
      <Label htmlFor={id} dir="auto" className={urdu ? "font-[family-name:var(--font-naskh)] text-[15px] font-bold text-[#1F2A44]" : "text-[13px] font-semibold text-[#3D4660]"}>
        {label}
      </Label>
      <div className="relative">
        <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[13px] text-[#6B7285]">{unit}</span>
        <Input
          id={id}
          type="number"
          min={0}
          step="any"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={cn("h-10 border-[#CFC9BA] bg-white text-right font-semibold tabular-nums", unit.length > 2 ? "pl-14" : "pl-10")}
        />
      </div>
    </div>
  )
}

interface SettingsFormProps {
  buttonPrices: Record<string, number>
  pricingSettings: OrderPricingSettings
  garmentPrices: GarmentBasePrices
}

// Split out so its useState initializers can read straight from the already-
// loaded query data -- this only mounts once both queries above have
// resolved, so no effect is needed to sync async data into local edit state.
function SettingsForm({ buttonPrices, pricingSettings, garmentPrices }: SettingsFormProps) {
  const [prices, setPrices] = useState<Record<string, string>>(() =>
    Object.fromEntries(BUTTON_TYPE_OPTIONS.map((option) => [option.value, String(buttonPrices[option.value] ?? 0)]))
  )
  const [baseTailoringAmount, setBaseTailoringAmount] = useState(String(pricingSettings.baseTailoringAmount))
  const [deliveryTurnaroundDays, setDeliveryTurnaroundDays] = useState(String(pricingSettings.deliveryTurnaroundDays))
  const [defaultClothAmount, setDefaultClothAmount] = useState(String(pricingSettings.defaultClothAmount))
  const [defaultShillingAmount, setDefaultShillingAmount] = useState(String(pricingSettings.defaultShillingAmount))
  const [defaultOthersAmount, setDefaultOthersAmount] = useState(String(pricingSettings.defaultOthersAmount))
  const [garmentBase, setGarmentBase] = useState<Record<string, string>>(() =>
    Object.fromEntries(GARMENT_KEYS.map((garment) => [garment, String(garmentPrices[garment])]))
  )
  const [status, setStatus] = useState<{ kind: "success" | "error"; message: string } | null>(null)

  const updateButtonPrices = useUpdateButtonPrices()
  const updatePricingSettings = useUpdatePricingSettings()
  const updateGarmentPrices = useUpdateGarmentBasePrices()
  const isSaving = updateButtonPrices.isPending || updatePricingSettings.isPending || updateGarmentPrices.isPending

  function toAmount(value: string): number {
    const parsed = parseFloat(value)
    return Number.isNaN(parsed) ? 0 : parsed
  }

  async function handleSave(event: FormEvent) {
    event.preventDefault()
    setStatus(null)
    const priceRows: ButtonTypePriceRow[] = BUTTON_TYPE_OPTIONS.map((option) => ({
      code: option.value,
      price: toAmount(prices[option.value] ?? "0"),
    }))
    const garmentPriceRows = Object.fromEntries(
      GARMENT_KEYS.map((garment) => [garment, toAmount(garmentBase[garment] ?? "0")])
    ) as GarmentBasePrices
    try {
      await Promise.all([
        updateGarmentPrices.mutateAsync(garmentPriceRows),
        updateButtonPrices.mutateAsync(priceRows),
        updatePricingSettings.mutateAsync({
          baseTailoringAmount: toAmount(baseTailoringAmount),
          deliveryTurnaroundDays: Math.trunc(toAmount(deliveryTurnaroundDays)) || 0,
          defaultClothAmount: toAmount(defaultClothAmount),
          defaultShillingAmount: toAmount(defaultShillingAmount),
          defaultOthersAmount: toAmount(defaultOthersAmount),
        }),
      ])
      setStatus({ kind: "success", message: "Settings saved." })
    } catch (error) {
      setStatus({ kind: "error", message: error instanceof Error ? error.message : "Could not save settings." })
    }
  }

  return (
    <form onSubmit={handleSave} className={PAGE}>
      <SettingsHeader>
        {status && (
          <span role="status" className={cn("text-sm font-semibold", status.kind === "success" ? "text-emerald-700" : "text-red-600")}>
            {status.message}
          </span>
        )}
        <Button type="submit" disabled={isSaving} className="h-10 bg-[#1F2A44] px-5 text-sm font-bold text-white hover:bg-[#2A3A5E]">
          {isSaving ? "Saving…" : "Save Settings"}
        </Button>
      </SettingsHeader>

      <div className={CARDS}>
        <SettingsCard title="Tailoring Amt" hint="Price for one piece, multiplied by the quantity on the order.">
          <div className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
            <NumberField id="base-shalwar-kameez" label="Shalwar Kameez" value={baseTailoringAmount} onChange={setBaseTailoringAmount} />
            {GARMENT_KEYS.map((garment) => (
              <NumberField
                key={garment}
                id={`base-${garment}`}
                label={GARMENTS[garment].titleEn}
                value={garmentBase[garment] ?? ""}
                onChange={(value) => setGarmentBase((prev) => ({ ...prev, [garment]: value }))}
              />
            ))}
          </div>
        </SettingsCard>

        <SettingsCard title="Silai / سلائی Prices" hint="Each silai picked on an order adds its price to Others Amt." className="lg:row-span-2">
          <div dir="rtl" className="grid grid-cols-2 gap-x-4 gap-y-4 lg:gap-y-9">
            {BUTTON_TYPE_OPTIONS.map((option) => (
              <NumberField
                key={option.value}
                id={`silai-${option.value}`}
                label={option.label}
                value={prices[option.value] ?? ""}
                onChange={(value) => setPrices((prev) => ({ ...prev, [option.value]: value }))}
                urdu
              />
            ))}
          </div>
        </SettingsCard>

        <SettingsCard title="Order Defaults" hint="Used when the box on an order is left empty. Delivery counts from Book Date.">
          <div className="grid grid-cols-2 gap-x-4 gap-y-3">
            <NumberField id="delivery-days" label="Delivery Time" unit="Days" value={deliveryTurnaroundDays} onChange={setDeliveryTurnaroundDays} />
            <NumberField id="default-cloth" label="Cloth Amount" value={defaultClothAmount} onChange={setDefaultClothAmount} />
            <NumberField id="default-shilling" label="Shiling Amt" value={defaultShillingAmount} onChange={setDefaultShillingAmount} />
            <NumberField id="default-others" label="Others Amt" value={defaultOthersAmount} onChange={setDefaultOthersAmount} />
          </div>
        </SettingsCard>
      </div>
    </form>
  )
}
