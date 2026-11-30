import { describe, expect, test } from "vitest"
import { EventTime } from "@rr0/data"
import { CaseService } from "./CaseService.js"
import { RR0Case } from "./RR0Case.js"

describe("CaseService", () => {

  const sighting = (time: string) => ({ eventType: "sighting", time: EventTime.parse(time) })

  test("dates a case by its first observation, its own time when it has no dated one", () => {
    const observed = { time: EventTime.parse("1950"), events: [sighting("1952-07-26"), sighting("1952-07-19"), { eventType: "interview", time: EventTime.parse("1940") }] } as unknown as RR0Case
    expect(CaseService.timeOf(observed)?.year?.value).toBe(1952)
    expect(CaseService.timeOf(observed)?.day?.value).toBe(19)
    const unobserved = { time: EventTime.parse("1950"), events: [] } as unknown as RR0Case
    expect(CaseService.timeOf(unobserved)?.year?.value).toBe(1950)
    expect(CaseService.timeOf({ events: [] } as unknown as RR0Case)).toBeUndefined()
  })
})
