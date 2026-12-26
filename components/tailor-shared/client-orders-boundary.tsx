import { QueryErrorResetBoundary } from "@tanstack/react-query"
import { Component, Suspense, type ReactNode } from "react"

class OrdersErrorBoundary extends Component<{ onRetry: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  retry = () => {
    this.props.onRetry()
    this.setState({ failed: false })
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <p role="alert" className="flex items-center gap-3 px-3 py-2 text-[14px] font-medium text-[#A12B1D]">
        Couldn&apos;t load orders — check the connection.
        <button type="button" onClick={this.retry} className="font-bold underline">
          Try again
        </button>
      </p>
    )
  }
}

// Loading and error states around a list that reads useClientOrders. Give it a
// `key` per client so an error for one client doesn't stick to the next.
export function ClientOrdersBoundary({ fallback, children }: { fallback: ReactNode; children: ReactNode }) {
  return (
    <QueryErrorResetBoundary>
      {({ reset }) => (
        <OrdersErrorBoundary onRetry={reset}>
          <Suspense fallback={fallback}>{children}</Suspense>
        </OrdersErrorBoundary>
      )}
    </QueryErrorResetBoundary>
  )
}
