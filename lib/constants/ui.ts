export const SEARCH_DEBOUNCE_MS = 200
// Pause after typing before the order sheets' client drop list searches. Just longer
// than the gap between keystrokes, so it runs as soon as typing stops (client request).
export const CLIENT_SUGGESTION_DEBOUNCE_MS = 150
export const COMBOBOX_CLOSE_DELAY_MS = 150
export const TOAST_LIMIT = 3
export const TOAST_AUTO_DISMISS_MS = 3500
// How long the order sheets' status card stays up. "loading" is replaced by its
// result; its limit only clears a loader whose request never came back.
export const TOAST_DURATION_MS = { loading: 20_000, info: 3500, success: 3500, error: 8000 }
// When the brand loader's logo is fully sewn, just before it fades to start over:
// 93% of its 3.6s timeline in globals.css.
export const BRAND_LOADER_COMPLETE_MS = 3350
