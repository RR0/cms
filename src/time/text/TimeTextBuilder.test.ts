import { RR0ContextImpl } from "../../RR0Context.js"
import { describe, expect, test } from "vitest"
import { cmsTestUtil } from "../../test/CMSTestUtil.js"
import { TimeTextBuilder } from "./TimeTextBuilder.js"
import { TimeContext } from "../TimeContext.mjs"

describe("timeTextBuilder", () => {

  const config = cmsTestUtil.config
  const timeTextBuilder = new TimeTextBuilder(cmsTestUtil.intlOptions)

  test("prints year", () => {
    {
      const context = new RR0ContextImpl("fr", new TimeContext(), config)
      context.time.setYear(2003)
      expect(timeTextBuilder.build(context)).toBe("2003")
    }
  })

  test("prints month", () => {
    {
      const context = new RR0ContextImpl("fr", new TimeContext(), config)
      context.time.setYear(2003)
      context.time.setMonth(9)
      expect(timeTextBuilder.build(context)).toBe("septembre 2003")
    }
    {
      const context = new RR0ContextImpl("en", new TimeContext(), config)
      context.time.setYear(2003)
      context.time.setMonth(9)
      expect(timeTextBuilder.build(context)).toBe("September 2003")
    }
  })

  test("prints day", () => {
    {
      const context = new RR0ContextImpl("fr", new TimeContext(), config)
      context.time.setYear(2003)
      context.time.setMonth(9)
      context.time.setDayOfMonth(23)
      expect(timeTextBuilder.build(context)).toBe("mardi 23 septembre 2003")
    }
    {
      const context = new RR0ContextImpl("en", new TimeContext(), config)
      context.time.setYear(2003)
      context.time.setMonth(9)
      context.time.setDayOfMonth(23)
      expect(timeTextBuilder.build(context)).toBe("Tuesday, September 23, 2003")
    }
  })

  test("prints midnight hour (0) instead of dropping it", () => {
    const context = new RR0ContextImpl("fr", new TimeContext(), config)
    context.time.setYear(1991)
    context.time.setMonth(9)
    context.time.setDayOfMonth(18)
    context.time.setHour(0)
    context.time.setMinutes(38)
    expect(timeTextBuilder.build(context)).toBe("mercredi 18 septembre 1991 à 00:38")
  })

  test("prints hour", () => {
    {
      const context = new RR0ContextImpl("fr", new TimeContext(), config)
      context.time.setYear(2003)
      context.time.setMonth(9)
      context.time.setDayOfMonth(23)
      context.time.setHour(16)
      expect(timeTextBuilder.build(context)).toBe("mardi 23 septembre 2003 à 16 h")
    }
    {
      const context = new RR0ContextImpl("en", new TimeContext(), config)
      context.time.setYear(2003)
      context.time.setMonth(9)
      context.time.setDayOfMonth(23)
      expect(timeTextBuilder.build(context)).toBe("Tuesday, September 23, 2003")
    }
  })

  test("prints the day of the week of the Julian calendar before the Gregorian one", () => {
    const text = (locale: string, year: number, month: number, day: number) => {
      const context = new RR0ContextImpl(locale as any, new TimeContext(), config)
      context.time.setYear(year)
      context.time.setMonth(month)
      context.time.setDayOfMonth(day)
      return timeTextBuilder.build(context)
    }
    expect(text("fr", 634, 2, 4)).toBe("vendredi 4 février 634")  // As told by Thomas the Presbyter
    expect(text("en", 634, 2, 4)).toBe("Friday, February 4, 634")
    expect(text("fr", 1066, 10, 14)).toBe("samedi 14 octobre 1066")  // Battle of Hastings
    expect(text("fr", 1453, 5, 29)).toBe("mardi 29 mai 1453")  // Fall of Constantinople
    expect(text("fr", 1492, 10, 12)).toBe("vendredi 12 octobre 1492")  // Columbus' landing
    expect(text("fr", 1582, 10, 4)).toBe("jeudi 4 octobre 1582")  // Last Julian day
    expect(text("fr", 1582, 10, 15)).toBe("vendredi 15 octobre 1582")  // First Gregorian one
  })
})
