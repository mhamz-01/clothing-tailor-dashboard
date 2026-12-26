// Error text for the tailor. A dropped connection surfaces as the browser's own
// "Failed to fetch", which says nothing useful on the shop floor.
export function errorMessage(error: unknown): string {
  if (!(error instanceof Error)) return "Something went wrong."
  if (/failed to fetch|networkerror|load failed/i.test(error.message)) return "No connection to the server — check the internet and try again."
  return error.message
}
