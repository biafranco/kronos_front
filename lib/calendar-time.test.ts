import { expect, it } from "vitest"
import { dateTimeField, readDateTimeField } from "./calendar-time"

it("uses the account zone for deadlines and preserves untouched instants", () => {
  const zone = "America/New_York"
  const saved = "2024-11-03T06:30:24.123Z"
  expect(dateTimeField(saved, zone)).toBe("2024-11-03T01:30")
  expect(readDateTimeField("2024-11-03T01:30", zone, saved)).toBe(saved)
  expect(readDateTimeField("2024-11-03T01:30", zone)).toBe("2024-11-03T05:30:00.000Z")
  expect(readDateTimeField("2024-03-10T02:30", zone)).toBeUndefined()
  expect(readDateTimeField("", zone)).toBeNull()
})
