import { HtmlRR0Context, RR0Context } from "../../RR0Context.js"
import { TimeTextBuilder } from "../text/TimeTextBuilder.js"
import { RelativeTimeTextBuilder } from "../text/RelativeTimeTextBuilder.js"
import { UrlUtil } from "../../util/url/UrlUtil.js"
import { TimeReplacer } from "./TimeReplacer.js"
import { TimeUrlBuilder } from "../TimeUrlBuilder.js"

export interface TimeRenderOptions {
  url: boolean
  contentOnly: boolean
  /**
   * The text says "between" right before this interval, so it reads "between X and Y" rather than "between X to Y".
   */
  between?: boolean
  /**
   * If a wording like "the day after" may replace the time. Defaults to true.
   */
  relativeWords?: boolean
  /**
   * The text already tells, right before the time, that it is approximate ("vers"): it is not told again.
   */
  approximated?: boolean
  /**
   * The text has a preposition right before the time ("le"): an approximation cannot be told before it ("le vers jeudi 12").
   */
  preposition?: boolean
  /**
   * The single unit to render a duration in, as EDTF designates it ("H": "P90M" is "1.5 hours").
   */
  unit?: string
}

export class TimeRenderer {

  protected readonly relativeTextBuilder: RelativeTimeTextBuilder

  constructor(readonly urlBuilder: TimeUrlBuilder, protected textBuilder: TimeTextBuilder) {
    this.relativeTextBuilder = new RelativeTimeTextBuilder(textBuilder)
  }

  render(context: HtmlRR0Context, previousContext?: RR0Context,
         options: TimeRenderOptions = {url: true, contentOnly: false}): HTMLElement {
    // The words written before the time tell its approximation, so its text must not tell it again ("vers vers 570")
    const contentOptions = options.contentOnly ? options : {...options, preposition: true}
    const {result, replacement} = this.renderContent(context, previousContext, contentOptions)
    if (!options.contentOnly) {
      const timeMessages = context.messages.context.time
      const time = context.time
      const message = time.getDayOfMonth() ? timeMessages.on : timeMessages.in
      const components = TimeTextBuilder.approximateComponents(time.date)
      const approximateDate = ["year", "month", "day"].some(name => components.has(name))
      result.append(message(approximateDate))
    }
    result.append(replacement)
    return result
  }

  renderContent(context: HtmlRR0Context, previousContext: RR0Context, options: TimeRenderOptions,
                renderOptions: Intl.DateTimeFormatOptions = this.textBuilder.options): {
    result: HTMLElement,
    replacement: HTMLElement
  } {
    const time = context.time
    const date = time.date
    const absoluteTimeUrl = this.urlBuilder.fromEdtf(date)
    const approximation = TimeTextBuilder.approximation(context, options.approximated, !options.preposition)
    const title = this.textBuilder.build(context, renderOptions, approximation)
    const text = (previousContext
      // "une heure plus tard" can't tell that a time is approximate
      ? this.relativeTextBuilder.build(previousContext, context, options.relativeWords !== false && !TimeTextBuilder.tells(approximation), approximation)
      : undefined) || title
    const file = context.file
    const currentFileName = file.name
    const doc = file.document
    let replacement: HTMLElement | undefined
    const timeEl = TimeReplacer.resolvedTime(context, date)
    if (title !== text) {
      timeEl.title = title
    }
    timeEl.textContent = text
    const dirName = currentFileName.substring(0, currentFileName.indexOf("/index"))
    const existingUrl = options.url && this.urlBuilder.matchExistingTimeFile(absoluteTimeUrl)
    if (existingUrl && existingUrl !== dirName) {
      const a = replacement = doc.createElement("a") as HTMLAnchorElement
      a.href = UrlUtil.absolute(existingUrl)
      a.append(timeEl)
    } else {
      replacement = timeEl
    }
    const result = file.document.createElement("span")
    result.className = "time-resolved"
    return {result, replacement}
  }
}
