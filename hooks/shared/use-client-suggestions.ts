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
}

// As-you-type client suggestions for the order sheets' client strip. Only
// type() starts a search, so values the form fills in by itself (a loaded
// client, Clear, Prev/Next) never pop the list open.
export function useClientSuggestions() {
  const [typed, setTyped] = useState<TypedSearch | null>(null)
  const debounced = useDebouncedValue(typed, CLIENT_SUGGESTION_DEBOUNCE_MS)
  // Each keystroke makes a new object, so this is true only once typing pauses.
  const active = typed !== null && typed === debounced ? typed : null

  const query = useQuery({
    queryKey: queryKeys.clientSuggestions(active?.field ?? "", active?.text ?? ""),
    queryFn: () => suggestClients(active!.field, active!.text),
    enabled: active !== null,
    // Clients are added/deleted from this same screen - never show an old list.
    staleTime: 0,
    gcTime: 0,
  })

  return {
    openField: active?.field ?? null,
    clients: query.data ?? [],
    isLoading: query.isPending,
    isError: query.isError,
    type(field: ClientSuggestionField, value: string) {
      const text = value.trim()
      setTyped(text ? { field, text } : null)
    },
    // With a field, closes only if that field's list is the current one, so a
    // late blur can't cancel a search just started in another field.
    close(field?: ClientSuggestionField) {
      setTyped((prev) => (field && prev?.field !== field ? prev : null))
    },
  }
}
