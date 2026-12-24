import { describe, expect, test } from "vitest"
import { cmsTestUtil } from "../test/CMSTestUtil.js"
import { SourceRenderer } from "./SourceRenderer.js"
import { SourceIndexStep } from "./SourceIndexStep.js"
import { SourceRegistry } from "./SourceRegistry.js"
import { HttpSource } from "../time/datasource/HttpSource.js"

describe("SourceIndexStep", () => {

  const url = "https://example.com/page.html"
  const renderer = new SourceRenderer(cmsTestUtil.time.timeTextBuilder)

  function newRegistry(headers: Record<string, string>, title = "Some page", onGet = () => {}): SourceRegistry {
    const http = {
      get: async (_url: URL, _init: object, resOut: { url?: string, headers?: Headers }) => {
        onGet()
        resOut.url = url
        resOut.headers = new Headers(headers)
        return {querySelector: () => ({textContent: title})}
      }
    } as unknown as HttpSource
    return new SourceRegistry(undefined, http, "https://rr0.org", {}, undefined)
  }

  test("a saved source keeps its date once read back", async () => {
    const context = cmsTestUtil.time.newHtmlContext("1/9/7/0/03/index.html")
    // Local time, as the date is told in the time zone of the build
    const registry = newRegistry({"last-modified": new Date(2025, 11, 18, 2, 14).toUTCString()})
    const source = await registry.createExternal(context, url)
    const text = renderer.render(context, source).textContent
    expect(text).toContain("18 décembre 2025")
    const saved = JSON.parse(SourceIndexStep.toJson(registry.registry))[url]
    expect(saved.publication.time).toBe("2025-12-18 02:14")
    expect(renderer.render(context, saved).textContent).toBe(text)
  })

  test("a source which tells no date is not given the one of the page citing it", async () => {
    const context = cmsTestUtil.time.newHtmlContext("1/9/7/0/03/index.html")
    const registry = newRegistry({})
    const source = await registry.createExternal(context, url)
    expect(source.publication.time).toBeUndefined()
    expect(renderer.render(context, source).textContent).toBe("Some page, example.com")
  })

  test("a page shown to robots is neither a title nor saved, and is asked once a build", async () => {
    const context = cmsTestUtil.time.newHtmlContext("1/9/7/0/03/index.html")
    let gets = 0
    const registry = newRegistry({}, "Client Challenge", () => gets++)
    const source = await registry.createExternal(context, url)
    expect(source.title).toBe(url)
    expect(await registry.createExternal(context, url)).toBe(source)
    expect(gets).toBe(1)
    expect(registry.registry).toEqual({})
  })

  test("the index is written readable, titles on a single line", async () => {
    const context = cmsTestUtil.time.newHtmlContext("1/9/7/0/03/index.html")
    const registry = newRegistry({}, "\n   Some\n  page ")
    await registry.createExternal(context, url)
    expect(SourceIndexStep.toJson(registry.registry)).toContain(`{\n  "${url}": {\n    "title": "Some page",\n`)
  })
})
