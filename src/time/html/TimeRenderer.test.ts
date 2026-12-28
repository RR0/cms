import { describe, expect, test } from "vitest"
import { cmsTestUtil } from "../../test/CMSTestUtil.js"

describe("TimeRenderer", () => {

  /** Renders a time with the words that introduce it, as the birth or the death of a person is. */
  const render = (timeStr: string, fileName = "1/9/9/0/08/index.html") => {
    const context = cmsTestUtil.time.newHtmlContext(fileName, "")
    context.time.updateFromStr(timeStr)
    return cmsTestUtil.time.timeElementFactory.create(context, undefined, {url: false, contentOnly: false}).textContent
  }

  test("tells an exact time", () => {
    expect(render("1928")).toBe("en 1928")
    expect(render("1928-05")).toBe("en mai 1928")
    expect(render("632-06-08")).toBe("le lundi 8 juin 632")
  })

  test("tells an approximate time once", () => {
    expect(render("~570")).toBe("vers 570")
    expect(render("~1928-05")).toBe("vers mai 1928")
    expect(render("1928-05-12~")).toBe("vers le samedi 12 mai 1928")
  })

  test("tells an approximate hour of an exact day once", () => {
    expect(render("1928-05-12 ~19:00")).toBe("le samedi 12 mai 1928 vers 19 h")
  })
})
