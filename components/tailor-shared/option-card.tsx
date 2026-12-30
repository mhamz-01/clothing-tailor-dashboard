import type { ReactNode } from "react"
import { PANEL_CLASS, PanelHeading } from "@/components/tailor-shared/panel"
import { cn } from "@/lib/utils"

// One card holding every option row of a form's middle column. Rows are
// separated by hairline dividers instead of being separate boxes with gaps,
// so the whole block reads as a single, calm surface. Radio rows share the spare height.
export function OptionCard({ children }: { children: ReactNode }) {
  return (
    <div className={cn(PANEL_CLASS, "flex h-full min-h-0 min-w-0 flex-col overflow-hidden")}>
      <PanelHeading en="Style options" ur="ڈیزائن" />
      <div className="flex min-h-0 flex-1 flex-col divide-y divide-tl-rule">{children}</div>
    </div>
  )
}
