import { describe, expect, test } from "vitest"
import { OutlineReplaceCommand } from "./OutlineReplaceCommand.js"
import { cmsTestUtil } from "../test/CMSTestUtil.js"

describe("OutlineReplaceCommand", () => {

  async function outline(body: string) {
    const html = `<nav><a class="outline-title" href="#_top"></a><ul class="outline"></ul></nav>${body}`
    const context = cmsTestUtil.newHtmlContext("time/test.html", html)
    await new OutlineReplaceCommand().execute(context)
    return context.file.document
  }

  test("lists section headings", async () => {
    const doc = await outline(`<section><h2>First</h2><p>a</p></section><section><h2>Second</h2></section>`)
    const items = Array.from(doc.querySelectorAll(".outline li"))
    expect(items.map(li => li.textContent)).toEqual(["First", "Second"])
    expect(items[0].querySelector("a").getAttribute("href")).toBe("/test/time/test.html#First")
  })

  test("keeps only the heading text, without notes, sources nor links", async () => {
    const doc = await outline(`<section><h2>La dissipation des cheveux d'ange<span class="note-id"><button>n7</button><span class="anchor" id="n7"></span><span class="note-contents" id="n7-contents">Voir <span class="source-id"><button>s4</button><span class="source-contents" id="s4-contents"><span class="people-resolved"><a href="/people/m/ManeyCharlesA/">Maney<img src="portrait.jpg" alt="Maney"></a></span></span></span></span></span> et <a href="/time/1/9/6/4/"><time>mai 1964</time></a></h2></section>`)
    const entry = doc.querySelector(".outline li a")
    expect(entry.querySelectorAll("a, img, button, [id]").length).toBe(0)
    expect(entry.textContent).toBe("La dissipation des cheveux d'ange et mai 1964")
    expect(entry.getAttribute("href")).toBe("/test/time/test.html#LaDissipationDesCheveuxDangeEtMai1964")
    expect(doc.getElementById("LaDissipationDesCheveuxDangeEtMai1964")).not.toBeNull()
  })

  test("nests lower-level headings", async () => {
    const doc = await outline(`<section><h2>Part</h2><section><h3>Sub <span class="source">src</span></h3></section></section>`)
    const items = Array.from(doc.querySelectorAll(".outline li"))
    expect(items.map(li => li.textContent)).toEqual(["Part", "Sub"])
    expect(items[1].querySelector("h3")).not.toBeNull()
  })
})
