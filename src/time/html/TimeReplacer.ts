import { HtmlRR0Context } from "../../RR0Context.js"
import { DomReplacement } from "../DomReplacement.js"
import { ObjectUtils } from "@rr0/common"
import { Level2Date, Level2Duration } from "@rr0/time"
import { HtmlDatetime } from "./HtmlDatetime.js"
import { TimeElementFactory } from "./TimeElementFactory.js"
import { TimeRenderOptions } from "./TimeRenderer.js"
import { TimeStringCompleter } from "./TimeStringCompleter.js"

/**
 * Replaces a <time> tag.
 */
export class TimeReplacer implements DomReplacement<HtmlRR0Context, HTMLTimeElement> {

  /**
   * Elements that don't break a sentence, so that the text before them is the text before the <time> they contain
   * ("between <strong><time>1989/1994</time></strong>").
   */
  static readonly inlineTags = ["STRONG", "EM", "B", "I", "U", "SPAN", "A"]

  protected readonly completer = new TimeStringCompleter()

  constructor(readonly factory: TimeElementFactory) {
  }

  /**
   * @param context The context to create the element in.
   * @param time The time the element is about, which `datetime` and `data-edtf` are set from.
   */
  static resolvedTime(context: HtmlRR0Context, time: Level2Date | Level2Duration): HTMLTimeElement {
    const replacement = context.file.document.createElement("time") as HTMLTimeElement
    HtmlDatetime.apply(replacement, time)
    return replacement
  }

  /**
   * @return The text that precedes an element in its sentence.
   */
  static precedingText(el: Element): string {
    let node: Node = el
    while (!node.previousSibling && node.parentElement && TimeReplacer.inlineTags.includes(node.parentElement.tagName)) {
      node = node.parentElement
    }
    return node.previousSibling?.textContent ?? ""
  }

  /**
   * @return The language of the passage holding an element, if it differs from its page's.
   */
  static passageLang(context: HtmlRR0Context, el: Element): string | undefined {
    const lang = el.closest("[lang]")?.getAttribute("lang")?.trim().substring(0, 2).toLowerCase()
    return lang && lang !== context.locale.substring(0, 2) ? lang : undefined
  }

  async replacement(pageContext: HtmlRR0Context, origEl: HTMLTimeElement): Promise<HTMLElement> {
    let replacement: HTMLElement | undefined
    if (origEl.dateTime || origEl.dataset.edtf || origEl.dataset.format === "none") {  // Already done, or not to be interpreted
      replacement = origEl
    } else {
      // A time in a passage of another language ("<blockquote lang='en'>") is rendered in that language
      const passageLang = TimeReplacer.passageLang(pageContext, origEl)
      // The time of a source (its publication date), or one out of context, is not the time the next times of the text follow
      const isolated = origEl.dataset.context === "none" || Boolean(origEl.closest(".source"))
      const context = passageLang ? pageContext.clone(passageLang) : isolated ? pageContext.clone() : pageContext
      const previousContext = origEl.dataset.context === "none" ? undefined : context.clone()
      const timeStr = origEl.textContent
      const {prefix, value, suffix} = this.completer.split(timeStr)
      const preceding = TimeReplacer.precedingText(origEl) + prefix
      const between = context.messages.context.time.between.test(preceding)
      // "en l'année suivante" is not French: after a preposition, the time is rendered in full
      const preposition = context.messages.context.time.preposition.test(preceding)
      const relativeWords = !preposition
      const approximated = context.messages.context.time.approximation.test(preceding)
      // A <time> already inside a link keeps that link: a link of its own would nest <a> in <a>, which the HTML
      // parser splits, closing the enclosing elements (a note, a source) early.
      const url = !origEl.closest("a")
      const options = {url, contentOnly: true, between, relativeWords, approximated, preposition, unit: origEl.dataset.unit}
      try {
        const durations = /^(~?)P([^/]+)\/P?([^/]+)$/.exec(value.trim())  // "P10M/12M"
        if (durations) {
          replacement = this.durationRange(context, previousContext, durations, options)
        } else {
          const completed = this.completer.complete(value.trim(), context.time)
          if (!this.completer.isInterpretable(completed)) {
            context.warn("Could not interpret time", timeStr)
          } else if (this.completer.isDayless(completed)) {
            context.warn("Could not resolve the day of time", timeStr)
          } else if (context.time.updateFromStr(completed)) {
            replacement = this.factory.create(context, previousContext, options)
          }
        }
      } catch (e) {  // One unrenderable time must not stop the others of the page
        context.warn("Could not render time", timeStr, (e as Error).message)
        replacement = undefined
      }
      if (!replacement) {
        replacement = origEl
      } else if (prefix || suffix) {  // Keep the words written around the time ("vers", "le soir")
        const wrapper = context.file.document.createElement("span")
        wrapper.className = "time-described"
        wrapper.append(prefix, replacement, suffix)
        replacement = wrapper
      }
      if (context !== pageContext && !isolated) {
        pageContext.time = context.time  // The next times of the page follow this one
      }
      context.debug("\tReplacing time", origEl.outerHTML, "with", ObjectUtils.asSet<HTMLElement>(replacement).outerHTML)
    }
    return replacement
  }

  /**
   * Renders a range of durations ("P10M/12M") as "from 10 to 12 minutes".
   */
  protected durationRange(context: HtmlRR0Context, previousContext: HtmlRR0Context | undefined,
                          durations: RegExpExecArray, options: TimeRenderOptions): HTMLElement | undefined {
    const [, approximate, from, to] = durations
    const fromContext = context.clone()
    const toContext = context.clone()
    let replacement: HTMLElement | undefined
    if (fromContext.time.updateFromStr(`${approximate}P${from.toUpperCase()}`)
      && toContext.time.updateFromStr(`${approximate}P${to.toUpperCase()}`)) {
      replacement = this.factory.createInterval(fromContext, toContext, previousContext, options)
    }
    return replacement
  }
}
