import { HtmlRR0Context } from "../RR0Context.js"
import { ReferenceGenerator } from "../ReferenceGenerator.js"
import { ReferencePopover } from "../ReferencePopover.js"

export class NoteRenderer {

  constructor(protected counter: ReferenceGenerator<any>) {
  }

  render(context: HtmlRR0Context, html: string): HTMLElement {
    const noteId = this.counter.next(context)
    const {element, contents} = ReferencePopover.create(context.file.document, "note", "Note", noteId, noteId)
    contents.innerHTML = html
    return element
  }
}
