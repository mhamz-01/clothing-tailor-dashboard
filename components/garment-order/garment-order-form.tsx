"use client"

import { useState } from "react"
import { GarmentBillingPanel } from "@/components/garment-order/garment-billing-panel"
import { GarmentMeasurementsPanel } from "@/components/garment-order/garment-measurements-panel"
import { GarmentOptionsPanel } from "@/components/garment-order/garment-options-panel"
import { ActionBar } from "@/components/tailor-shared/action-bar"
import { ClientLookupSection } from "@/components/tailor-shared/client-lookup-section"
import { ClientMatchPickerModal } from "@/components/tailor-shared/client-match-picker-modal"
import { PartDesignTable } from "@/components/tailor-shared/part-design-table"
import { DiscardConfirmDialog, type DiscardPrompt } from "@/components/tailor-shared/discard-confirm-dialog"
import { OrderHistoryNavigator } from "@/components/tailor-shared/order-history-navigator"
import { PreviousMeasurementsPanel } from "@/components/tailor-shared/previous-measurements-panel"
import { RecordNoBox } from "@/components/tailor-shared/record-no-box"
import { ORDER_COLUMNS_CLASS, ORDER_LEFT_CLASS, ORDER_RIGHT_CLASS } from "@/components/tailor-shared/strip-controls"
import { PrintSaveDialog } from "@/components/tailor-shared/print-save-dialog"
import { ReceiptPreviewDialog } from "@/components/tailor-shared/receipt-preview-dialog"
import { SaveAsNewDialog } from "@/components/tailor-shared/save-as-new-dialog"
import { StatusToast } from "@/components/tailor-shared/status-toast"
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
import { withRetiredChoice } from "@/lib/constants/shalwar-kameez"
import { useGarmentOrderForm } from "@/hooks/garment-order/use-garment-order-form"
import { useFitBoard } from "@/hooks/shared/use-fit-board"
import type { GarmentDefinition } from "@/types/garment-form"

const FIVE_BUTTONS_FLAG = "5_btn"

// Order-entry board for one garment of the Waistcoat / Pant / Coat / Shirt
// family. The layout is shared: client strip over measurements and style options
// on the left; Record No., part designs and billing down the right; action bar
// below. What each panel shows comes from the GarmentDefinition. All state lives in useGarmentOrderForm.
export function GarmentOrderForm({ definition }: { definition: GarmentDefinition }) {
  const form = useGarmentOrderForm(definition)
  const { state, lookup, status } = form
  const [discardPrompt, setDiscardPrompt] = useState<DiscardPrompt | null>(null)
  const { screenRef, boardRef } = useFitBoard()
  const hasPairs = definition.measurements.some((m) => m.secondColumn)

  const { buttonType } = definition
  const buttonOptions =
    buttonType &&
    withRetiredChoice(buttonType.choices, buttonType.retired, state.values.buttonTypes).map((choice) => ({
      value: choice.value,
      label: choice.label,
      checked: state.values.buttonTypes.includes(choice.value),
      onChange: () => form.toggleButtonType(choice.value),
    }))

  const fiveButtonsItem = {
    key: FIVE_BUTTONS_FLAG,
    label: "5 Buttons",
    checked: state.values.flags.includes(FIVE_BUTTONS_FLAG),
    onChange: () => form.toggleFlag(FIVE_BUTTONS_FLAG),
  }

  return (
    <div ref={screenRef} className="h-dvh w-full overflow-clip bg-[#EDE9DF]">
      <div
        ref={boardRef}
        className="relative flex h-[770px] w-[1610px] origin-top-left flex-col overflow-hidden bg-[#EDE9DF]"
      >
        {/* z-30: the History details list paints over the client strip (z-20). */}
        <div className="anim-fade-down relative z-30 flex h-8 flex-none items-center gap-2.5 border-b border-[#0F1626] bg-[#1F2A44] px-3 text-white">
          <span className="font-[family-name:var(--font-naskh)] text-[14px] font-bold" dir="rtl">
            {definition.titleUr}
          </span>
          <span className="h-3.5 w-px bg-[#C3CADB]" />
          <span className="text-[12px] font-bold tracking-[0.06em] text-[#C3CADB] uppercase">
            {`${definition.titleEn} Measurement & Order Sheet`}
          </span>
          <div className="ml-auto">
            <OrderHistoryNavigator history={form.measurementHistory} recordNo={state.loadedOrderId} actions={form.orderHistory} />
          </div>
          <span className="h-3.5 w-px bg-[#C3CADB]" />
          <span className="text-[12px] font-bold text-[#C3CADB]">
            Record No. {/* Min width, so History stays put as the number changes. */}
            <b className="inline-block min-w-10 text-right tabular-nums text-white">{form.recordNo || "—"}</b>
          </span>
        </div>

        <div className="anim-stagger flex min-h-0 flex-1 flex-col gap-2 p-2.5">
          <div className={ORDER_COLUMNS_CLASS}>
            <div className={ORDER_LEFT_CLASS}>
              <ClientLookupSection
                clientNo={state.clientNo}
                clientNoValidation={lookup.clientNoValidation}
                bookDate={state.bookDate}
                lastOrderDate={state.lastOrderDate}
                pBal={state.pBal}
                clientName={state.clientName}
                phoneNo={state.phoneNo}
                orderType={definition.key}
                onClientNoChange={(value) => form.setField("clientNo", value)}
                onBookDateChange={(value) => form.setField("bookDate", value)}
                onPBalChange={(value) => form.setField("pBal", value)}
                onClientNameChange={(value) => form.setField("clientName", value)}
                onPhoneNoChange={(value) => form.setField("phoneNo", value)}
                onSearchClientName={lookup.handleSearchClientName}
                onSearchPhone={lookup.handleSearchPhone}
                onSearchClientNo={lookup.handleSearchClientNo}
                onAddClient={lookup.handleAddClient}
                onSelectExistingClient={lookup.handleSelectExistingClient}
                onClientDeleted={lookup.handleClientDeleted}
              />

              <div className={`grid min-h-0 flex-1 gap-2 ${hasPairs ? "grid-cols-[300px_1fr]" : "grid-cols-[228px_1fr]"}`}>
                <div className="relative grid min-h-0 grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)]">
                  <GarmentMeasurementsPanel
                    measurements={definition.measurements}
                    values={state.values.measurements}
                    onChange={form.setMeasurement}
                    note={state.values.note}
                    onNoteChange={form.setNote}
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

                <GarmentOptionsPanel
                  definition={definition}
                  options={state.values.options}
                  flags={state.values.flags}
                  onOptionChange={form.setOption}
                  onToggleFlag={form.toggleFlag}
                />
              </div>
            </div>

            <div className={ORDER_RIGHT_CLASS}>
              <RecordNoBox recordNo={form.recordNo} onSearch={form.handleSearchRecord} onChange={form.setRecordNo} />
              {definition.hasPartDesigns && (
                <PartDesignTable rows={state.values.parts} onSizeChange={form.updatePart} fiveButtonsItem={fiveButtonsItem} />
              )}
              <GarmentBillingPanel
                order={state.order}
                deliveryDate={form.deliveryDate}
                billing={form.billing}
                placeholders={form.placeholders}
                quantityLabel={definition.quantityLabel}
                showOthersAmt={definition.showOthersAmt}
                buttonOptions={buttonOptions}
                onChange={form.setOrderField}
              />
            </div>
          </div>

          <ActionBar
            onPrintReceipt={form.openReceiptPreview}
            onSave={form.requestSave}
            onClear={() => setDiscardPrompt({ action: "clear", unsaved: form.hasUnsavedChanges() })}
            onPrev={lookup.handlePrev}
            onNext={lookup.handleNext}
            prevDisabled={!lookup.canGoPrev}
            nextDisabled={!lookup.canGoNext}
            onPrint={form.printFlow.handlePrint}
            onDelete={form.handleDelete}
            deleteDisabled={!form.canDelete}
            onExit={() => setDiscardPrompt({ action: "exit", unsaved: form.hasUnsavedChanges() })}
          />
        </div>
      </div>

      {/* Outside the scaled board on purpose: anything nested in it shrinks with
          the transform, and toasts/dialogs must stay legible at native size. */}
      <StatusToast statusMsg={status.statusMsg} statusKind={status.statusKind} onDismiss={status.dismiss} />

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
        open={lookup.matchPicker !== null}
        matches={lookup.matchPicker?.matches ?? []}
        onOpenChange={(open) => !open && lookup.closeMatchPicker()}
        onSelect={lookup.handleSelectClientMatch}
      />

      <AlertDialog open={lookup.pendingNav !== null} onOpenChange={(open) => !open && lookup.cancelNavigation()}>
        <AlertDialogContent className="w-full max-w-sm gap-3 rounded-[10px] border border-[#DDD8CC] bg-white p-5 shadow-xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-[14px] font-bold text-[#1B2233]">Discard unsaved changes?</AlertDialogTitle>
            <AlertDialogDescription className="text-[12px] text-[#565D70]">
              This order has changes that haven&apos;t been saved. Moving to the {lookup.pendingNav === "prev" ? "previous" : "next"}{" "}
              client will lose them.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel className="h-9" onClick={lookup.cancelNavigation}>
              Stay here
            </AlertDialogCancel>
            <AlertDialogAction className="h-9" onClick={lookup.confirmDiscardAndNavigate}>
              Discard and continue
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={form.deleteConfirmOpen} onOpenChange={(open) => !open && form.cancelDelete()}>
        <AlertDialogContent className="w-full max-w-sm gap-3 rounded-[10px] border border-[#DDD8CC] bg-white p-5 shadow-xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-[14px] font-bold text-[#1B2233]">Delete this record?</AlertDialogTitle>
            <AlertDialogDescription className="text-[12px] text-[#565D70]">
              {definition.titleEn} record {state.recordNo} for {state.clientName || "this client"} will be permanently removed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel className="h-9" onClick={form.cancelDelete}>
              Keep it
            </AlertDialogCancel>
            <AlertDialogAction className="h-9" onClick={form.confirmDelete}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
