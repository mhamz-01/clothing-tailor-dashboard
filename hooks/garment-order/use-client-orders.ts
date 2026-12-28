"use client"

import { queryOptions, useQueryClient, useSuspenseQuery } from "@tanstack/react-query"
import { fetchClientOrders } from "@/lib/queries/client-order-history"
import { queryKeys } from "@/lib/queries/keys"
import type { HistoryGarmentType } from "@/types/order-history"

// Reopening within this window is served from cache. Saving or deleting an order
// (or its client) drops the cached list, so it never hides a change made here.
const STALE_MS = 30 * 1000

function clientOrdersOptions(clientNo: string, garmentType: HistoryGarmentType) {
  return queryOptions({
    queryKey: queryKeys.clientOrders(clientNo, garmentType),
    queryFn: () => fetchClientOrders(clientNo, garmentType),
    staleTime: STALE_MS,
    retry: 1,
  })
}

// Past orders behind the title bar's History strip and the measurement history icon. Suspends while
// loading and throws on failure - render inside <Suspense> + an error boundary.
export function useClientOrders(clientNo: string, garmentType: HistoryGarmentType) {
  return useSuspenseQuery(clientOrdersOptions(clientNo, garmentType)).data
}

// Starts the fetch early (pointer over the field) so the list is often ready on click.
export function usePrefetchClientOrders() {
  const queryClient = useQueryClient()
  return (clientNo: string, garmentType: HistoryGarmentType) => void queryClient.prefetchQuery(clientOrdersOptions(clientNo, garmentType))
}
