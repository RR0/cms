/**
 * Builds the HTML of a numbered reference (source, note) whose contents pop over the text.
 *
 * The id is a `<button>` invoking a native `popover` (no script): a click or a tap opens it, a click elsewhere or
 * Escape closes it. The contents are a sibling of the button, not a child, since a button may not hold the links a
 * source or a note contains. The style shows the same contents on hover, and places them against the id with anchor
 * positioning, trying the other sides when there is no room on the right or below.
 *
 * ```html
 * <span class="source-id">
 *   <button type="button" popovertarget="s1-contents" aria-label="Source s1">s1</button>
 *   <span id="s1" class="anchor" aria-hidden="true"></span>
 *   <span id="s1-contents" class="source-contents" popover>…</span>
 * </span>
 * ```
 */
export class ReferencePopover {

  /**
   * @param doc The document to create elements in.
   * @param kind The reference kind, which prefixes the CSS classes ("source" → "source-id", "source-contents").
   * @param label The accessible name of the kind ("Source", "Note").
   * @param text The displayed id ("s1", "a").
   * @param anchorId The id of the anchor that a link to this reference targets.
   * @returns The reference element, and the element to fill with its contents.
   */
  static create(doc: Document, kind: string, label: string, text: string,
                anchorId: string): { element: HTMLElement, contents: HTMLElement } {
    const element = doc.createElement("span")
    element.className = `${kind}-id`
    const contentsId = `${anchorId}-contents`
    const button = doc.createElement("button")
    button.type = "button"
    button.setAttribute("popovertarget", contentsId)
    button.setAttribute("aria-label", `${label} ${text}`)
    button.textContent = text
    const anchor = doc.createElement("span")
    anchor.id = anchorId
    anchor.className = "anchor"
    anchor.setAttribute("aria-hidden", "true")
    const contents = doc.createElement("span")
    contents.id = contentsId
    contents.className = `${kind}-contents`
    contents.setAttribute("popover", "")
    element.append(button, anchor, contents)
    return {element, contents}
  }
}
