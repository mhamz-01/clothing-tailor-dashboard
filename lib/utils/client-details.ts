import { CLIENT_NO_PATTERN } from "@/lib/constants/tailor-form"

// Why the client strip isn't ready to save or print, or null when it is.
export function clientDetailsError(client: { clientNo: string; clientName: string; phoneNo: string }): string | null {
  const missing = [
    !client.clientNo.trim() && "Client No",
    !client.clientName.trim() && "Client Name",
    !client.phoneNo.trim() && "Phone No",
  ].filter((label) => label !== false)

  if (missing.length === 3) return "Client No, Client Name, and Phone No are required."
  if (missing.length) return `${missing.join(" and ")} ${missing.length > 1 ? "are" : "is"} required.`
  if (!CLIENT_NO_PATTERN.test(client.clientNo.trim())) return "Client No must be a letter-number, e.g. A-1."
  return null
}
