import { AnchorReplacer } from "./AnchorReplacer.js"
import { cmsTestUtil } from "../test/CMSTestUtil.js"

import { JSDOM } from "jsdom"
import { beforeEach, describe, expect, test } from "vitest"

describe("AnchorReplacer", () => {

  let document: Document

  beforeEach(async () => {
    document = new JSDOM().window.document
  })

  test("parse relative internal url", async () => {
    const context = cmsTestUtil.newHtmlContext("science/crypto/ufo/enquete/dossier", "")
    const replacer = new AnchorReplacer("https://rr0.org/", [])
    const a = document.createElement("a")
    a.href = "Roswell"
    a.textContent = "Roswell"
    const replaced = (await replacer.replacement(context, a)) as HTMLAnchorElement
    expect(replaced.target).toBe("")
    expect(replaced.href).toBe("Roswell/")
  })

  test("parse absolute internal file", async () => {
    const context = cmsTestUtil.newHtmlContext("science/crypto/ufo/enquete/dossier", "")
    const replacer = new AnchorReplacer("https://rr0.org/", [])
    const a = document.createElement("a")
    a.href = "/Contact.html"
    a.textContent = "Contact"
    const replaced = (await replacer.replacement(context, a)) as HTMLAnchorElement
    expect(replaced.target).toBe("")
    expect(replaced.href).toBe("/Contact.html")
  })

  test("parse absolute internal url", async () => {
    const context = cmsTestUtil.newHtmlContext("science/crypto/ufo/enquete/dossier", "")
    const replacer = new AnchorReplacer("https://rr0.org/", [])
    const a = document.createElement("a")
    a.href = "/time/pluies"
    a.textContent = "pluies"
    const replaced = (await replacer.replacement(context, a)) as HTMLAnchorElement
    expect(replaced.target).toBe("")
    expect(replaced.href).toBe("/time/pluies/")
  })

  test("parse absolute external url", async () => {
    const context = cmsTestUtil.newHtmlContext("science/crypto/ufo/enquete/dossier", "")
    const replacer = new AnchorReplacer("https://rr0.org/", [])
    const a = document.createElement("a")
    a.href = "https://wikipedia.org"
    a.textContent = "Wikipedia"
    const replaced = (await replacer.replacement(context, a)) as HTMLAnchorElement
    expect(replaced.target).toBe("_blank")
    expect(replaced.href).toBe("https://wikipedia.org/")
  })

  test("parse url with anchor", async () => {
    const context = cmsTestUtil.newHtmlContext("science/crypto/ufo/enquete/dossier", "")
    const replacer = new AnchorReplacer("https://rr0.org/", [])
    const a = document.createElement("a")
    a.href = "enquete/dossier/11Septembre/WTC/crashes#passeport"
    a.textContent = "Passeports"
    const replaced = (await replacer.replacement(context, a)) as HTMLAnchorElement
    expect(replaced.href).toBe("enquete/dossier/11Septembre/WTC/crashes/#passeport")
    expect(replaced.target).toBe("")
  })

  test.each([
    ["/science/crypto/ufo/enquete/meprise/nuage#Effondrements", "/science/crypto/ufo/enquete/meprise/nuage/#Effondrements"],
    ["/place?q=a#b", "/place/?q=a#b"],
    ["/place/#LosAlamos", "/place/#LosAlamos"],
    ["glossair.html#VTOL", "glossair.html#VTOL"],
    ["#Formes", "#Formes"]
  ])("trailing slash of %s", async (href, expected) => {
    const context = cmsTestUtil.newHtmlContext("science/crypto/ufo/enquete/dossier", "")
    const a = document.createElement("a")
    a.href = href
    const replaced = await new AnchorReplacer("https://rr0.org/", []).replacement(context, a)
    expect(replaced.getAttribute("href")).toBe(expected)
  })
})
