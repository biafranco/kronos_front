import { DateTime } from "luxon"

const fieldFormat = "yyyy-MM-dd'T'HH:mm"

export function dateTimeField(value: string | null | undefined, timezone: string) {
  return value ? DateTime.fromISO(value, { zone: timezone }).toFormat(fieldFormat) : ""
}

// A field has minute precision. Preserve the saved instant if the user did not edit it.
export function readDateTimeField(value: string, timezone: string, original?: string | null) {
  if (!value) return null
  if (original && dateTimeField(original, timezone) === value) return original
  const local = DateTime.fromISO(value, { zone: timezone })
  if (!local.isValid || local.toFormat(fieldFormat) !== value) return undefined
  return (DateTime.min(...local.getPossibleOffsets()) ?? local).toUTC().toISO()!
}
