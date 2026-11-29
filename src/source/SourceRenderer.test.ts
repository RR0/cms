import { describe, expect, test } from "vitest"
import { cmsTestUtil } from "../test/CMSTestUtil.js"
import { SourceRenderer } from "./SourceRenderer.js"
import { RR0SourceType, Source } from "@rr0/data"

describe("SourceRenderer", () => {

  const renderer = new SourceRenderer(cmsTestUtil.time.timeTextBuilder)

  test("render a source relying on another one", () => {
    const context = cmsTestUtil.time.newHtmlContext("1/9/7/0/03/index.html")
    const tvShow = {
      title: "Entre Nous avec Renaud Evrard",
      url: "https://moselle.tv/entre-nous-avec-renaud-evrard",
      publication: {publisher: "Moselle TV", time: "2024-03-06"}
    } as unknown as Source<RR0SourceType>
    const announcement = {
      title: "Renaud Évrard : la psychologie du paranormal",
      url: "https://editions.univ-lorraine.fr/edul/announcement/view/10",
      publication: {publisher: "Éditions de l'Université de Lorraine", time: "2024-03-11"},
      sources: [tvShow]
    } as unknown as Source<RR0SourceType>
    const el = renderer.render(context, announcement)
    expect(el.textContent).toBe(
      "Renaud Évrard : la psychologie du paranormal, Éditions de l'Université de Lorraine, lundi 11 mars 2024, d'après Entre Nous avec Renaud Evrard, Moselle TV, mercredi 6 mars 2024")
    expect(el.querySelectorAll("a")[1].href).toBe("https://moselle.tv/entre-nous-avec-renaud-evrard")
  })

  test("render a source without previous sources as before", () => {
    const context = cmsTestUtil.time.newHtmlContext("1/9/7/0/03/index.html")
    const source = {title: "Some title", publication: {publisher: "Some publisher"}} as unknown as Source<RR0SourceType>
    expect(renderer.render(context, source).textContent).toBe("Some title, Some publisher")
  })
})
