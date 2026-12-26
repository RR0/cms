import { MessageUtils } from "../lang/RR0Messages.js"
import { RR0TimeMessages } from "./RR0TimeMessages.js"

export class RR0TimeMessages_en implements RR0TimeMessages {
  duration = {
    years: (n: number): string => MessageUtils.quantity(n, "year", "en"),
    months: (n: number): string => MessageUtils.quantity(n, "month", "en"),
    days: (n: number): string => MessageUtils.quantity(n, "day", "en"),
    hours: (n: number): string => MessageUtils.quantity(n, "hour", "en"),
    minutes: (n: number): string => MessageUtils.quantity(n, "minute", "en"),
    seconds: (n: number): string => MessageUtils.quantity(n, "second", "en"),
    lastSeparator: " and ",
    approximate: (txt: string): string => `${txt} approximately`
  }
  relative = {
    year: {
      before: "the year before",
      after: "the year after"
    },
    month: {
      before: "le month before",
      after: "the month after",
      later: "a month later"
    },
    day: {
      before: "the day before",
      after: "the day after"
    },
    hour: {
      before: "one hour before",
      after: "one hour later"
    }
  }
  on = (approximate: boolean): string => {
    return (approximate ? "around " : "on")
  }
  in = (approximate: boolean): string => (approximate ? "around " : "")
  fromTo = (startReplacement: string, endReplacement: string): string => startReplacement + " to " + endReplacement
  between = /\bbetween\s*$/i
  preposition = /\b(?:in|on|at|from|to|until|till|since|by|before|after|during|of|for|between|the)\s*$/i
  approximation = /\b(?:around|about|circa|approximately|ca\.)\s*$/i
  betweenAnd = (startReplacement: string, endReplacement: string): string => startReplacement + " and " + endReplacement
  dateTime = (date: string, time: string, approximate: boolean): string => `${date} ${approximate ? "around" : "at"} ${time}`
  starting = (approximate: boolean): string => "starting " + (approximate ? "" : "the ")
}
