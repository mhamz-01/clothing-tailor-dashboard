"use client"

import { useEffect, useRef, useState } from "react"
import { ActionBar } from "@/components/tailor-shared/action-bar"
import { ClientLookupSection } from "@/components/tailor-shared/client-lookup-section"
import { ClientMatchPickerModal } from "@/components/tailor-shared/client-match-picker-modal"
import { MeasurementsPanel } from "@/components/shalwar-kameez/measurements-panel"
import { OrderSummaryPanel } from "@/components/shalwar-kameez/order-summary-panel"
import { PartDesignTable } from "@/components/tailor-shared/part-design-table"
import { DiscardConfirmDialog, type DiscardPrompt } from "@/components/tailor-shared/discard-confirm-dialog"
import { OrderHistoryNavigator } from "@/components/tailor-shared/order-history-navigator"
import { PreviousMeasurementsPanel } from "@/components/tailor-shared/previous-measurements-panel"
import { PrintSaveDialog } from "@/components/tailor-shared/print-save-dialog"
import { ReceiptPreviewDialog } from "@/components/tailor-shared/receipt-preview-dialog"
import { SaveAsNewDialog } from "@/components/tailor-shared/save-as-new-dialog"
import { StatusToast } from "@/components/tailor-shared/status-toast"
import { StyleOptionsPanel } from "@/components/shalwar-kameez/style-options-panel"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { useShalwarKameezForm } from "@/hooks/shalwar-kameez/use-shalwar-kameez-form"

const BOARD_WIDTH = 1610
const BOARD_HEIGHT = 770

// Order-entry form for the Shalwar Kameez category, rebuilt to match the
// Claude Design spec (project "Shalwar Kameez Measurement Dashboard",
// file "Shalwar Kameez Dashboard.dc.html") pixel-for-pixel: a fixed
// 1360x764 board, uniformly scaled to fit the viewport (never reflows,
// never overflows — small screens just see a smaller board, same
// proportions) on a full-viewport #DDD8CC backdrop. All state lives in
// use-shalwar-kameez-form; this component only lays the panels out.
export function ShalwarKameezForm() {
  const form = useShalwarKameezForm()
  const { state } = form
  const [discardPrompt, setDiscardPrompt] = useState<DiscardPrompt | null>(null)
  const boardRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function fit() {
      const el = boardRef.current
      if (!el) return
      const scale = Math.min(window.innerWidth / BOARD_WIDTH, window.innerHeight / BOARD_HEIGHT)
      el.style.transform = `scale(${scale})`
    }
    fit()
    window.addEventListener("resize", fit)
    return () => window.removeEventListener("resize", fit)
  }, [])

  return (
    <div className="flex h-screen w-screen items-center justify-center overflow-clip bg-[#0F1626]">
      <div
        ref={boardRef}
        style={{ width: BOARD_WIDTH, height: BOARD_HEIGHT }}
        className={`relative flex flex-none origin-center flex-col overflow-hidden bg-[#EDE9DF] shadow-[0_6px_34px_rgba(0,0,0,0.45)]`}
      >
        {/* Title bar */}
        {/* z-30: the History details list paints over the client strip (z-20). */}
        <div className="anim-fade-down relative z-30 flex h-8 flex-none items-center gap-2.5 border-b border-[#0F1626] bg-[#1F2A44] px-3 text-white">
          <span className="font-[family-name:var(--font-naskh)] text-[14px] font-bold" dir="rtl">
            شلوار قمیض
          </span>
          <span className="h-3.5 w-px bg-[#C3CADB]" />
          <span className="text-[12px] font-bold tracking-[0.06em] text-[#C3CADB] uppercase">Measurement &amp; Order Sheet</span>
          <div className="ml-auto">
            <OrderHistoryNavigator history={form.measurementHistory} recordNo={Number(state.recordNo) || null} actions={form.orderHistory} />
          </div>
          <span className="h-3.5 w-px bg-[#C3CADB]" />
          <span className="text-[12px] font-bold text-[#C3CADB]">
            Record No. {/* Min width, so History stays put as the number changes. */}
            <b className="inline-block min-w-10 text-right tabular-nums text-white">{state.recordNo || "—"}</b>
          </span>
        </div>

        <div className="anim-stagger flex min-h-0 flex-1 flex-col gap-2 p-2.5">
          <ClientLookupSection
            clientNo={state.clientNo}
            clientNoValidation={form.clientNoValidation}
            bookDate={state.bookDate}
            lastOrderDate={state.lastOrderDate}
            recordNo={state.recordNo}
            pBal={state.pBal}
            clientName={state.clientName}
            phoneNo={state.phoneNo}
            onClientNoChange={(value) => form.updateField("clientNo", value)}
            onBookDateChange={form.updateBookDate}
            onPBalChange={(value) => form.updateField("pBal", value)}
            onClientNameChange={(value) => form.updateField("clientName", value)}
            onPhoneNoChange={(value) => form.updateField("phoneNo", value)}
            onSearchRecord={form.handleSearchRecord}
            onSearchClientName={form.handleSearchClientName}
            onSearchPhone={form.handleSearchPhone}
            onSearchClientNo={form.handleSearchClientNo}
            onAddClient={form.handleAddClient}
            onSelectExistingClient={form.handleSelectExistingClient}
            onClientDeleted={form.handleClientDeleted}
          />

          <div className="grid min-h-0 flex-1 grid-cols-[228px_1fr_432px] gap-2">
            <div className="relative grid min-h-0 grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)]">
              <MeasurementsPanel
                rows={form.measurementRows}
                note={state.note}
                onNoteChange={(value) => form.updateField("note", value)}
                extraNo1={state.extraNo1}
                onExtraNo1Change={(value) => form.updateField("extraNo1", value)}
                extraNo2={state.extraNo2}
                onExtraNo2Change={(value) => form.updateField("extraNo2", value)}
                history={form.measurementHistory}
              />
              {form.previousMeasurements && (
                <PreviousMeasurementsPanel
                  key={form.previousMeasurements.recordNo}
                  previous={form.previousMeasurements}
                  onClose={form.closePreviousMeasurements}
                />
              )}
            </div>

            <StyleOptionsPanel
              styleFlagItems={form.styleFlagItems}
              largeButtonsItem={form.largeButtonsItem}
              pocketOptions={form.pocketOptions}
              bainOptions={form.bainOptions}
              collarOptions={form.collarOptions}
              damanOptions={form.damanOptions}
              bainSize={state.bainSize}
              onBainSizeChange={(value) => form.updateField("bainSize", value)}
              collarSize={state.collarSize}
              onCollarSizeChange={(value) => form.updateField("collarSize", value)}
              shalwarZipItem={form.shalwarZipItem}
            />

            <div className="flex min-h-0 flex-col gap-2">
              <PartDesignTable rows={state.partDesigns} onSizeChange={form.updatePartDesign} fiveButtonsItem={form.fiveButtonsItem} />
              <OrderSummaryPanel
                order={state.order}
                onOrderFieldChange={form.updateOrderField}
                tailoringAmount={form.tailoringAmount}
                defaultAmounts={form.defaultAmounts}
                total={form.total}
                balance={form.balance}
                buttonOptions={form.buttonOptions}
              />
            </div>
          </div>

          <ActionBar
            onPrintReceipt={form.handlePrintReceipt}
            onSave={form.requestSave}
            onClear={() => setDiscardPrompt({ action: "clear", unsaved: form.hasUnsavedChanges() })}
            onPrev={form.handlePrev}
            onNext={form.handleNext}
            prevDisabled={!form.canGoPrev}
            nextDisabled={!form.canGoNext}
            onPrint={form.printFlow.handlePrint}
            onExit={() => setDiscardPrompt({ action: "exit", unsaved: form.hasUnsavedChanges() })}
          />
        </div>
      </div>

      {/* Rendered outside the scaled board on purpose -- the board is
          CSS-transform-scaled to fit the viewport, so anything nested
          inside it shrinks along with it on any screen smaller than
          1610x770 (i.e. almost every real screen). Kept at native size here
          so it stays legible regardless of how small the board itself gets
          scaled down to. */}
      <StatusToast statusMsg={state.statusMsg} statusKind={state.statusKind} onDismiss={form.dismissStatus} />

      <DiscardConfirmDialog
        prompt={discardPrompt}
        onCancel={() => setDiscardPrompt(null)}
        onConfirm={() => {
          setDiscardPrompt(null)
          if (discardPrompt?.action === "exit") form.handleExit()
          else form.clearForm()
        }}
      />

      <PrintSaveDialog
        open={form.printFlow.open}
        saved={form.printFlow.saved}
        choice={form.printFlow.choice}
        onChoose={form.printFlow.setChoice}
        newOrder={form.newOrder}
        onCancel={form.printFlow.cancel}
        onPrintOnly={form.printFlow.printOnly}
        onSaveAndPrint={form.printFlow.saveAndPrint}
      />

      <SaveAsNewDialog
        open={form.saveAsNewOpen}
        order={form.newOrder}
        onCancel={form.cancelSaveAsNew}
        onConfirm={form.confirmSaveAsNew}
      />

      <ReceiptPreviewDialog
        open={form.receiptPreviewOpen}
        html={form.receiptHtml}
        onCancel={form.closeReceiptPreview}
        onConfirm={form.confirmPrintReceipt}
      />

      <ClientMatchPickerModal
        open={form.clientMatchPicker !== null}
        matches={form.clientMatchPicker?.matches ?? []}
        onOpenChange={(open) => !open && form.closeClientMatchPicker()}
        onSelect={form.handleSelectClientMatch}
      />

      <AlertDialog open={form.pendingNav !== null} onOpenChange={(open) => !open && form.cancelNavigation()}>
        <AlertDialogContent className="w-full max-w-sm gap-3 rounded-[10px] border border-[#DDD8CC] bg-white p-5 shadow-xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-[14px] font-bold text-[#1B2233]">Discard unsaved changes?</AlertDialogTitle>
            <AlertDialogDescription className="text-[12px] text-[#565D70]">
              This order has changes that haven&apos;t been saved. Moving to the {form.pendingNav === "prev" ? "previous" : "next"}{" "}
              client will lose them.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel className="h-9" onClick={form.cancelNavigation}>
              Stay here
            </AlertDialogCancel>
            <AlertDialogAction className="h-9" onClick={form.confirmDiscardAndNavigate}>
              Discard and continue
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
