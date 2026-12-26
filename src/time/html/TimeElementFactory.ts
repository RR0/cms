import { HtmlRR0Context, RR0Context } from "../../RR0Context.js"
import { TimeRenderer, TimeRenderOptions } from "./TimeRenderer.js"
import { TimeReplacer } from "./TimeReplacer.js"
import { RR0TimeMessages } from "../RR0TimeMessages.js"
import { Level2Duration, Level2Interval } from "@rr0/time"

type Level2DurationOutSpec = NonNullable<Level2Duration["components"]>
type DurationUnit = keyof RR0TimeMessages["duration"] & keyof Level2DurationOutSpec

/**
 * Creates <time> elements from time strings.
 */
export class TimeElementFactory {

  /**
   * The EDTF designators of duration units.
   */
  protected static readonly units: Record<string, DurationUnit> = {
    Y: "years", MM: "months", D: "days", H: "hours", M: "minutes", S: "seconds"
  }

  /**
   * Units that convert to each other, with their length. The two groups don't: a month has no fixed number of days.
   */
  protected static readonly unitGroups: Partial<Record<DurationUnit, number>>[] = [
    {years: 12, months: 1},
    {days: 86400, hours: 3600, minutes: 60, seconds: 1}
  ]

  constructor(readonly renderer: TimeRenderer) {
  }

  create(context: HtmlRR0Context, previousContext: HtmlRR0Context | undefined,
         options: TimeRenderOptions): HTMLElement | undefined {
    let replacement: HTMLElement | undefined
    const time = context.time
    const interval = time.interval as Level2Interval
    if (interval) {
      const fromContext = context.clone()
      fromContext.time.date = interval.start
      let end = interval.end
      if (end) {
        const toContext = context.clone()
        toContext.time.date = end
        context.time = toContext.time // Latest date is current date
        replacement = this.createInterval(fromContext, toContext, previousContext, options)
      } else {
        replacement = this.createStarting(fromContext, previousContext, options)
      }
    }
    if (!replacement) {
      replacement = this.valueReplacement(context, previousContext, options)
    }
    return replacement
  }

  createInterval(fromContext: HtmlRR0Context, toContext: HtmlRR0Context, previousContext: HtmlRR0Context,
                 options: TimeRenderOptions): HTMLElement | undefined {
    let replacement: HTMLElement
    options = {...options, relativeWords: false}  // "the day after at 22 h" can't start or end an interval
    const startReplacement = this.valueReplacement(fromContext, previousContext, options)
    if (startReplacement) {
      const from = fromContext.time
      const to = toContext.time
      const sameDay = from.getDayOfMonth() && from.getYear() === to.getYear() && from.getMonth() === to.getMonth()
        && from.getDayOfMonth() === to.getDayOfMonth()
      const endReplacement = sameDay  // "21:00/22:00" ends at "22 h", not at "Tuesday 22 May 1517 at 22 h"
        ? this.valueReplacement(toContext, fromContext, options)
        : this.valueReplacement(toContext, previousContext, options)
      if (endReplacement && endReplacement.outerHTML !== startReplacement.outerHTML) {
        replacement = fromContext.file.document.createElement("span")
        replacement.className = "time-interval"
        const timeMessages = fromContext.messages.context.time
        replacement.innerHTML = options.between
          ? timeMessages.betweenAnd(startReplacement.outerHTML, endReplacement.outerHTML)
          : timeMessages.fromTo(startReplacement.outerHTML, endReplacement.outerHTML)
      }
    }
    return replacement
  }

  protected createStarting(fromContext: HtmlRR0Context, previousContext: HtmlRR0Context,
                 options: TimeRenderOptions): HTMLElement | undefined {
    options = {...options, relativeWords: false}  // Not "à partir de l'année suivante"
    const {result, replacement} = this.renderer.renderContent(fromContext, previousContext, options)
    let startingReplacement: HTMLElement
    startingReplacement = fromContext.file.document.createElement("span")
    startingReplacement.className = "time-interval"
    const approximate = !fromContext.time.getDayOfMonth()
    startingReplacement.textContent = fromContext.messages.context.time.starting(approximate)
    result.append(startingReplacement, replacement)
    return result
  }

  protected valueReplacement(context: HtmlRR0Context, previousContext: RR0Context | undefined,
                             options: TimeRenderOptions = {url: true, contentOnly: false}): HTMLElement | undefined {
    let replacement: HTMLElement | undefined
    if (context.time.duration) {
      replacement = this.durationReplacement(context, options.unit)
    } else {
      replacement = this.dateTimeReplacement(context, previousContext, options)
    }
    return replacement
  }

  /**
   * @param unitCode The EDTF designator of the unit to count in ("H").
   * @return The duration told in that unit only, or undefined if it cannot be converted to it.
   */
  protected inUnit(context: HtmlRR0Context, duration: Level2Duration, unitCode: string): string | undefined {
    const unit = TimeElementFactory.units[unitCode.trim().toUpperCase()]
    const group = TimeElementFactory.unitGroups.find(group => unit && group[unit])
    const written = Object.entries(duration.components ?? duration.toSpec()).filter(([, comp]) => comp?.value !== undefined)
    if (!group || !written.every(([name, comp]) => group[name as DurationUnit] && typeof comp.value === "number")) {
      context.warn("Could not render duration", duration.toString(), "in unit", unitCode)
      return undefined
    }
    const total = written.reduce((sum, [name, comp]) => sum + (comp.value as number) * group[name as DurationUnit]!, 0)
    return context.messages.context.time.duration[unit](total / group[unit]!)
  }

  /**
   * The units to render a duration with: "P90M" is 1 hour and 30 minutes. But months and years have no fixed length, so
   * a duration which is not written with them is not converted to them: "P45D" is 45 days, "P12000H" is 12000 hours.
   */
  protected durationSpec(duration: Level2Duration): Level2DurationOutSpec {
    const spec = duration.toSpec() as Level2DurationOutSpec
    const written = duration.components
    const converted = written && !written.years && !written.months && (spec.years || spec.months)
    return converted ? written : spec
  }

  protected durationReplacement(context: HtmlRR0Context, unit?: string): HTMLTimeElement | undefined {
    const duration = context.time.duration
    const items: string[] = []
    const messages = context.messages.context.time.duration
    const counted = unit && this.inUnit(context, duration, unit)
    if (counted) {
      items.push(counted)
    }
    const spec = counted ? {} : this.durationSpec(duration)
    const years = spec.years
    if (years) {
      items.push(messages.years(years.value))
    }
    const months = spec.months
    if (months) {
      items.push(messages.months(months.value))
    }
    const days = spec.days
    if (days) {
      items.push(messages.days(days.value))
    }
    const hours = spec.hours
    if (hours) {
      items.push(messages.hours(hours.value))
    }
    const minutes = spec.minutes
    if (minutes) {
      items.push(messages.minutes(minutes.value))
    }
    const seconds = spec.seconds
    if (seconds) {
      items.push(messages.seconds(seconds.value))
    }
    let replacement: HTMLTimeElement | undefined
    if (items.length > 0) {
      let replacementStr = items.join(", ")
      if (items.length > 1) {
        let last = replacementStr.lastIndexOf(", ")
        replacementStr = replacementStr.substring(0, last) + messages.lastSeparator + items[items.length - 1]
      }
      if (context.time.approximate) {
        replacementStr = messages.approximate(replacementStr)
      }
      replacement = TimeReplacer.resolvedTime(context, duration)
      replacement.classList.add("duration")
      replacement.textContent = replacementStr
    }
    return replacement
  }

  protected dateTimeReplacement(
    context: HtmlRR0Context, previousContext: RR0Context | null,
    options: TimeRenderOptions = {url: true, contentOnly: false}
  ): HTMLElement | undefined {
    let replacement: HTMLElement | undefined = undefined
    if (context.time.isDefined()) {
      replacement = this.renderer.render(context, previousContext, options)
    }
    return replacement
  }
}
