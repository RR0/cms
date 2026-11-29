import { describe, expect, test } from "vitest"
import { JSDOM } from "jsdom"
import { ReferencePopover } from "./ReferencePopover.js"

describe("ReferencePopover", () => {

  test("renders a button invoking the popover of its contents", () => {
    const doc = new JSDOM().window.document
    const {element, contents} = ReferencePopover.create(doc, "source", "Source", "s1", "s1")
    contents.innerHTML = `Author: <a href="https://example.com">Title</a>`
    expect(element.outerHTML).toBe(
      `<span class="source-id"><button type="button" popovertarget="s1-contents" aria-label="Source s1">s1</button><span id="s1" class="anchor" aria-hidden="true"></span><span id="s1-contents" class="source-contents" popover="">Author: <a href="https://example.com">Title</a></span></span>`)
  })

  test("keeps the id as first child text, as RR0HttpDatasource reads it", () => {
    const doc = new JSDOM().window.document
    const {element} = ReferencePopover.create(doc, "note", "Note", "d1", "deprecated-1")
    expect(element.childNodes[0].textContent).toBe("d1")
    expect(element.querySelector(".anchor")!.id).toBe("deprecated-1")
    expect(element.querySelector(".note-contents")!.id).toBe("deprecated-1-contents")
  })
})
