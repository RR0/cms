import { SourceRenderer } from "./SourceRenderer.js"
import { HtmlRR0Context } from "../RR0Context.js"
import { SourceFactory } from "./SourceFactory.js"
import { ReferenceGenerator } from "../ReferenceGenerator.js"
import { ReferencePopover } from "../ReferencePopover.js"

/**
 * Replaces a source tag with the actual source web UI.
 *
 * To give sources a number, the source replacer holds the current source count.
 */
export class SourceReplacer {

  constructor(protected renderer: SourceRenderer, protected readonly factory: SourceFactory,
              protected counter: ReferenceGenerator<any>) {
  }

  async replacement(context: HtmlRR0Context, original: HTMLElement): Promise<HTMLElement> {
    const sourceId = this.counter.next(context)
    const {element, contents} = ReferencePopover.create(context.file.document, "source", "Source", sourceId, sourceId)
    await this.content(context, original, contents)
    return element
  }

  protected async content(context: HtmlRR0Context, original: HTMLElement, container: HTMLElement) {
    const href = (original as HTMLAnchorElement).href
    if (href) {
      const source = await this.factory.create(context, href)
      await this.renderer.renderContent(context, source, container)
    } else {
      container.innerHTML = original.innerHTML
    }
  }
}
