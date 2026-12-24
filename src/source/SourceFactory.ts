import { HtmlRR0Context } from "../RR0Context.js"
import path from "path"
import { Level2Date as EdtfDate } from "@rr0/time"
import { JSDOM } from "jsdom"
import { HttpSource } from "../time/datasource/HttpSource.js"
import { TimeService } from "../time/TimeService.js"
import { FileContents } from "@javarome/fileutil"
import { AllDataService, Publication, RR0SourceType, Source } from "@rr0/data"

/**
 * Create Source objects.
 */
export class SourceFactory {
  /**
   * Titles of the pages that sites show to robots, instead of the requested one.
   */
  protected static readonly robotTitle = /^(client challenge|just a moment|attention required|access denied|pardon our interruption|robot check|are you a robot|security check|403 forbidden|429 too many requests)/i

  /**
   * External sources whose page could not be read, so that their title is only their URL.
   */
  protected readonly unread = new WeakSet<Source<RR0SourceType>>()

  constructor(protected dataService: AllDataService, protected http: HttpSource, protected baseUrl: string,
              protected options: Intl.DateTimeFormatOptions, protected time: TimeService) {
  }

  /**
   * Create a Source object from an anchor's URL.
   *
   * @param context
   * @param href The anchor's URL string.
   */
  async create(context: HtmlRR0Context, href: string): Promise<Source<RR0SourceType>> {
    return href.startsWith("http") ? await this.createExternal(context, href) : await this.createInternal(context, href)
  }

  /**
   * Create a Source object from a link referencing an internal page of the site.
   *
   * @param context
   * @param href
   */
  async createInternal(context: HtmlRR0Context, href: string): Promise<Source<RR0SourceType>> {
    if (path.dirname(href).startsWith("/")) {
      href = href.substring(1)
    }
    const hashPos = href.lastIndexOf("#")
    let hash: string
    if (hashPos > 0) {
      hash = href.substring(hashPos + 1)
      href = href.substring(0, hashPos)
    } else {
      hash = undefined
    }
    const ext = path.extname(href)
    let source: Source<RR0SourceType>
    const sourceTypes = ["article", "book", "website",
      undefined   // TODO: Remove undefined when type is set in all .json files
    ]
    switch (ext) {
      case ".htm":
      case ".html":
        source = await this.fromPage(href, hash)
        break
      case ".json":
        const sources = await this.dataService.getFromDir<Source<RR0SourceType>>(path.dirname(href), sourceTypes,
          [path.basename(href)])
        source = sources?.[0]
        break
      default: {
        const sources = await this.dataService.getFromDir<Source<RR0SourceType>>(ext ? path.dirname(href) : href,
          sourceTypes,
          ["index.json", "people.json"])
        source = sources?.[0]
        if (!source) {
          source = await this.fromPage(path.join(href, "index.html"), hash)
        }
      }
    }
    const publication = source.publication
    if (publication && !publication.time) {
      publication.time = this.time.contextFromFileName(context, href)?.date
    }
    if (hash) {
      source.index = hash
    }
    return source as Source<RR0SourceType>
  }

  /**
   * Create a Source object from a link referencing a page outside the site.
   *
   * @param context
   * @param href
   */
  async createExternal(context: HtmlRR0Context, href: string): Promise<Source<RR0SourceType>> {
    const resOut: Partial<Response> = {}
    let title: string
    let lastModif: string
    let publisher: string
    let read = true
    try {
      const doc = await this.http.get(new URL(href), {}, resOut)
      const pageTitle = doc.querySelector("title")?.textContent.replace(/\s+/g, " ").trim()
      if (!pageTitle) {
        throw new Error("No title")
      }
      if (SourceFactory.robotTitle.test(pageTitle)) {
        throw new Error(`Robots are answered "${pageTitle}"`)
      }
      href = resOut.url || href
      title = pageTitle
      lastModif = resOut.headers.get("last-modified")
    } catch (e) {
      context.error("Could not fetch source from " + href, e.message)
      title = href
      read = false
    }
    publisher = resOut.headers?.get("host") ?? new URL(href).host  // No response when the fetch failed
    // No date is better than the one of the citing page, which says nothing about the source.
    const time = lastModif ? EdtfDate.fromDate(new Date(lastModif)) : undefined
    const publication: Publication = {publisher, time}
    const source: Source<RR0SourceType> = {
      title,
      url: href,
      events: [],
      previousSourceRefs: [],
      publication
    }
    if (!read) {
      this.unread.add(source)
    }
    return source
  }

  async fromPage(href: string, hash = ""): Promise<Source<RR0SourceType>> {
    const filePath = path.extname(href) ? href : path.join(href, "index.html")
    const fileContents = FileContents.read(filePath)
    const doc = new JSDOM(fileContents.contents).window.document.documentElement
    const url = new URL(href, this.baseUrl)
    if (hash) {
      url.hash = hash
    }
    const values = Array.from(this.dataService.pathToData.values())
    const data = values.find(value => filePath.startsWith(value[0]?.dirName))
    let title: string
    if (data) {
      title = data[0].title
    } else {
      title = doc.querySelector("title").textContent
    }
    const publisher = doc.querySelector("meta[name='copyright']")?.getAttribute("content")
    const authors = Array.from(doc.querySelectorAll("meta[name='author']")).map(meta => meta.getAttribute("content"))
    return {
      title,
      url: url.href,
      events: [],
      previousSourceRefs: [],
      authors,
      publication: {publisher, time: undefined}
    }
  }
}
