import { HtmlSsgContext, ReplaceCommand } from "ssg-api"
import { StringUtil } from "../util/string/StringUtil.js"
import { LocalAnchor } from "../LocalAnchor.js"
import path from "path"

/**
 * Creates page outline from sections tags.
 */
export class OutlineReplaceCommand implements ReplaceCommand<HtmlSsgContext> {

  async execute(context: HtmlSsgContext): Promise<void> {
    const file = context.file
    const dom = file.dom
    const outputDoc = file.document
    const inputDoc = file.document
    const ul = outputDoc.querySelector(".outline")
    if (!ul) {
      context.error("Could not find .outline in", context.file.name)
      return
    }
    const from = inputDoc.documentElement
    if (this.process(context, from, ul, 2)) {
      outputDoc.querySelector(".outline-title").textContent = "Sommaire"
    }
    file.dom = dom
  }

  async contentStepEnd() {
    // NOP
  }

  protected process(context: HtmlSsgContext, from: Element, target: Element, level: number): boolean {
    let added = false
    const sectionsHeadings = from.querySelectorAll("section h" + level)
    const articlesHeadings = from.querySelectorAll("article h" + level)
    const headings = Array.from(sectionsHeadings).concat(Array.from(articlesHeadings))
    const outputDoc = context.file.document
    for (const titleElem of headings) {
      const outlineElem = this.outlineHeading(outputDoc, titleElem)
      const text = outlineElem.textContent.trim()
      if (text) {
        const localAnchor = StringUtil.textToCamel(text)
        const anchor = LocalAnchor.create(outputDoc, localAnchor)
        titleElem.prepend(anchor)
        const a = outputDoc.createElement("a")
        const outDir = "/out"
        const fileName = context.file.name.startsWith(outDir) ? context.file.name.substring(
          outDir.length) : context.file.name
        a.href = path.join("/", fileName) + "#" + localAnchor
        a.appendChild(outlineElem)
        const li = outputDoc.createElement("li")
        li.appendChild(a)
        target.appendChild(li)
        added = true
        this.process(context, titleElem.parentElement!, target, level + 1)
      }
    }
    return added
  }

  /**
   * Elements of a heading that never belong in the outline: note and source calls (with their popover contents),
   * anchors, pictures (portraits of resolved people) and buttons.
   */
  static readonly excludedSelector = ".note, .note-id, .source, .source-id, .anchor, img, button, sup"

  /**
   * Builds the outline entry for a heading: the same heading level holding the heading's text only, without links,
   * notes, sources or ids, so that the outline entry is a single link to the section.
   */
  protected outlineHeading(outputDoc: Document, titleElem: Element): Element {
    const clone = titleElem.cloneNode(true) as Element
    for (const excluded of Array.from(clone.querySelectorAll(OutlineReplaceCommand.excludedSelector))) {
      excluded.remove()
    }
    for (const link of Array.from(clone.querySelectorAll("a"))) {
      link.replaceWith(...Array.from(link.childNodes))
    }
    for (const withId of Array.from(clone.querySelectorAll("[id]"))) {
      withId.removeAttribute("id")
    }
    const outlineElem = outputDoc.createElement(titleElem.tagName.toLowerCase())
    outlineElem.textContent = clone.textContent.replace(/\s+/g, " ").trim()
    return outlineElem
  }
}
