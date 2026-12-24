"use client"

import { useQuery } from "@tanstack/react-query"
import { useState } from "react"
import { useDebouncedValue } from "@/hooks/shared/use-debounced-value"
import { CLIENT_SUGGESTION_DEBOUNCE_MS } from "@/lib/constants/ui"
import { suggestClients } from "@/lib/queries/garment-orders"
import { queryKeys } from "@/lib/queries/keys"
import type { ClientSuggestionField } from "@/types/garment-order"

interface TypedSearch {
  field: ClientSuggestionField
  text: string
  // Same number from the first letter until the list closes.
  session: number
}

// As-you-type client suggestions for the order sheets' client strip. Only
// type() starts a search, so values the form fills in by itself (a loaded
// client, Clear, Prev/Next) never pop the list open.
export function useClientSuggestions() {
  const [typed, setTyped] = useState<TypedSearch | null>(null)
  const debounced = useDebouncedValue(typed, CLIENT_SUGGESTION_DEBOUNCE_MS)
  // Lags behind `typed` by the pause, so mid-typing it is still the previous
  // search of this session (list stays up) or null on the first letters.
  const search = typed !== null && debounced?.session === typed.session ? debounced : null

  const query = useQuery({
    queryKey: [...queryKeys.clientSuggestions(search?.field ?? "", search?.text ?? ""), search?.session ?? 0],
    // The signal drops a search still running when a newer one replaces it.
    queryFn: ({ signal }) => suggestClients(search!.field, search!.text, signal),
    enabled: search !== null,
    // Keeps the current rows up while the next search runs, instead of blinking -
    // but never rows from before the list was last closed.
    placeholderData: (previous, previousQuery) =>
      search !== null && previousQuery?.queryKey.at(-1) === search.session ? previous : undefined,
    // Clients are added/deleted from this same screen - never show an old list.
    staleTime: 0,
    gcTime: 0,
  })

  return {
    openField: typed?.field ?? null,
    clients: query.data ?? [],
    isLoading: query.isPending,
    isError: query.isError,
    type(field: ClientSuggestionField, value: string) {
      const text = value.trim()
      const now = Date.now()
      setTyped((prev) => (text ? { field, text, session: prev?.field === field ? prev.session : now } : null))
    },
    // With a field, closes only if that field's list is the current one, so a
    // late blur can't cancel a search just started in another field.
    close(field?: ClientSuggestionField) {
      setTyped((prev) => (field && prev?.field !== field ? prev : null))
    },
  }
}
