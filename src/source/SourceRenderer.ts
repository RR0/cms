import { HtmlRR0Context } from "../RR0Context.js"
import { TimeTextBuilder } from "../time/text/TimeTextBuilder.js"
import { Source } from "@rr0/data"
import { TimeContext } from "../time/TimeContext.mjs"

/**
 * Render a case summary for a RR0 web page.
 */
export class SourceRenderer {

  constructor(readonly timeTextBuilder: TimeTextBuilder) {
  }

  render(context: HtmlRR0Context, source: Source): HTMLElement {
    const sourceEl = context.file.document.createElement("span")
    sourceEl.className = "source"
    this.renderContent(context, source, sourceEl)
    return sourceEl
  }

  renderContent(context: HtmlRR0Context, source: Source, container: HTMLElement): void {
    const doc = context.file.document
    const sourceContext = context.clone()
    const authors = source.authors
    if (authors?.length > 0) {
      let sep: string = ""
      for (const author of authors) {
        const peopleTag = doc.createElement("span")
        peopleTag.className = "peopl"
        peopleTag.textContent = author
        container.append(sep, peopleTag)
        sep = " & "   // Will be escaped as &amp;
      }
      container.append(` : `)
    }
    const pubItems: (HTMLElement | string)[] = []
    const title = source.title
    if (title) {
      if (source.url) {   // Online source?
        const sourceLink = doc.createElement("a") as HTMLAnchorElement
        sourceLink.innerHTML = title
        sourceLink.href = source.url
        pubItems.push(sourceLink)
      } else {
        pubItems.push(title)
      }
    }
    const publication = source.publication
    if (publication) {
      const publisher = publication.publisher
      if (publisher) {
        const copyright = doc.createElement("i")
        copyright.textContent = publisher
        pubItems.push(copyright)
      }
      let timeValue = publication.time
      if (timeValue) {
        sourceContext.time.reset()
        if (timeValue instanceof TimeContext) {
          if (timeValue.isDefined()) {
            Object.assign(sourceContext.time, timeValue)
          }
        } else {
          sourceContext.time.updateFromStr(timeValue as unknown as string)
        }
        pubItems.push(this.timeTextBuilder.build(sourceContext))
      }
      if (source.index) {
        pubItems.push(source.index.toString())
      }
    }
    let sep = ""
    for (const pubItem of pubItems) {
      container.append(sep, pubItem)
      sep = ", "
    }
    this.renderPreviousSources(context, source, container, pubItems.length > 0)
  }

  /**
   * Render the sources a source relies upon (a news item reporting a TV show, for instance), as "…, d'après …".
   */
  protected renderPreviousSources(context: HtmlRR0Context, source: Source, container: HTMLElement,
                                  hasContents: boolean): void {
    const previousSources = (source.sources || []) as Source[]
    if (previousSources.length > 0) {
      const messages = context.messages.source
      container.append(hasContents ? ", " : "", messages.from, " ")
      let sep = ""
      for (const previousSource of previousSources) {
        container.append(sep)
        this.renderContent(context, previousSource, container)
        sep = messages.separator
      }
    }
  }
}
