# @rr0/cms

[![npm](https://img.shields.io/npm/v/@rr0/cms)](https://www.npmjs.com/package/@rr0/cms)

The static website generator of [RR0](https://rr0.org), an encyclopedia of unexplained phenomena. From HTML pages with
light markup and JSON files, it generates a website where dates, people, places, organizations, sources and units are
rendered in the language of the page, and linked together.

It relies on [ssg-api](https://www.npmjs.com/package/ssg-api) to generate the pages. You can use it:

- **as a whole**, to generate a website organized like RR0's, with your own contents;
- **piece by piece**, by picking some of its replacement commands for your own `ssg-api` build.

It was designed for ufological data, but most of its data types (time, place, people, organizations, sources, notes)
are not specific to that topic.

## What it does

You write standard HTML, and the generator completes it:

| You write                                              | It becomes, in an English page                       | In a French page                                |
|--------------------------------------------------------|------------------------------------------------------|-------------------------------------------------|
| `<time>1972-08-12</time>`                              | Saturday, August 12, 1972                            | samedi 12 août 1972                             |
| `<time>2023-10-12 19:00~</time>`                       | around Thursday, October 12, 2023 at 07 PM           | vers le jeudi 12 octobre 2023 à 19 h            |
| `<time>1972/1974</time>`                               | 1972 to 1974                                         | 1972 à 1974                                     |
| `<time>P2H3M</time>`                                   | 2 hours and 3 minutes                                | 2 heures et 3 minutes                           |
| `<span class="people">Josef Allen Hynek</span>`        | a link to the page of that people, if there is one   | (same)                                          |
| `<span class="place">Socorro (New Mexico)</span>`      | a place that can be shown on a map                   | (same)                                          |
| `<span class="source">…</span>`                        | a numbered reference, opening as a popover           | (same)                                          |
| `<span class="note">…</span>`                          | a numbered note, opening as a popover                | (same)                                          |

Times are links when the site has a page about them, and are rendered relatively to the previous one when it makes sense.
See the documentation about [time](https://github.com/RR0/cms/blob/master/src/time/html/README.md) and
[sources](https://github.com/RR0/cms/blob/master/src/source/README.md).

It also:

- converts quantities to metric units (`UnitReplaceCommand`);
- resolves SSI directives (`<!--#include virtual="…" -->`, `<!--#set var="…" -->`), so that pages share headers and footers;
- generates the outline of pages, the directories of people and cases, a search index, and `OpenGraph` previews;
- links pages with their translations (`index.html` and `index_en.html`);
- converts the redirections of an `.htaccess` file for Netlify;
- imports chronologies from external databases (NUFORC, FUFORA, Base OVNI France, URECAT, SCEAU, ufo-search), through
  [datasources](https://github.com/RR0/cms/blob/master/src/time/datasource/README.md).

## Installation

```shell
npm install @rr0/cms ssg-api
```

This is an ES module, with its TypeScript declarations included. It requires Node 22 or later.

It depends on [canvas](https://www.npmjs.com/package/canvas), a native module which downloads its binary when installed:
don't use `--ignore-scripts`, or run `npm rebuild canvas` afterwards.

## Usage

### Generate a website

```ts
import { CMSGenerator } from "@rr0/cms"
import { SsiIfReplaceCommand, StringEchoVarReplaceCommand } from "ssg-api"

const generator = new CMSGenerator({
  contentRoots: ["index.html", "time/**/*.html", "people/**/*.html"], // The pages to generate
  copies: ["**/*.css", "**/*.png"],                                   // The files to copy as they are
  outDir: "out",
  locale: "en",                                                       // The default language
  siteBaseUrl: "https://example.org/",
  mail: "me@example.org",
  googleMapsApiKey: process.env.GOOGLE_MAPS_API_KEY!,                 // To locate places
  timeFormat: { year: "numeric", month: "long", day: "numeric", weekday: "long", hour: "2-digit", minute: "2-digit" },
  dataOptions: {
    time: { rootDir: "time", files: ["time/1/9/7/2/index.html"] },    // The pages that times can link to
    org: { rootDir: "org", files: [] }
  },
  directoryPages: ["people/index.html"],
  directoryOptions: { root: "people/index.html" },                    // The page that lists all people
  directoryExcluded: [],
  ufoCaseDirectoryFile: "cases/index.html",                           // The page that lists all cases
  ufoCasesExclusions: [],
  sourceRegistryFileName: "source/index.json",                        // Where the fetched sources are remembered
  mappings: [],                                                       // The external databases to import
  contentReplacers: [new StringEchoVarReplaceCommand(), new SsiIfReplaceCommand()]
})
await generator.generate({ force: "true", reindex: ["search"] })
```

The pages named in these options have to exist, as well as one per initial of the people's names
(`people/h/index.html` for `people/h/HynekJosefAllen/people.json`). They are templates, where
`<!--#echo var="directories" -->` is replaced by the list. Each page must have its own `<title>`.

For a complete example, see how rr0.org is generated: [`build.ts`](https://github.com/RR0/rr0.org/blob/master/build.ts).

People are read from `people.json` files, cases from `case.json` files and organizations from `index.json` files, as
described by [`@rr0/data`](https://www.npmjs.com/package/@rr0/data).

`generate()` accepts the following options:

| Option     | Effect                                                                                    |
|------------|-------------------------------------------------------------------------------------------|
| `force`    | `"true"` to generate all pages, instead of those whose source has changed                 |
| `reindex`  | `["search"]` and/or `["sources"]`, to generate the search index and the index of sources  |
| `books`    | Generates the tables of contents of books                                                 |

### Pick a command

Each feature is an `ssg-api` replacement command, that can be used without the rest. For instance, `UnitReplaceCommand`
converts quantities described with the [schema.org vocabulary](https://schema.org/QuantitativeValue):

```html
<span itemscope itemtype="https://schema.org/QuantitativeValue"><span itemprop="value">165.9</span>
  <span itemprop="unitCode" content="NMI">nautical miles</span></span>
```

is rendered as `<span title="165.9 NMI">307 km</span>`. It knows miles, feet, inches, miles per hour, nautical miles,
knots and pounds.

### Test your own commands

`@rr0/cms/test` exports the utilities used by the tests of this package, to create a page in memory and execute a command on it.
Files are relative to a `test` directory, which must exist:

```js
import { UnitReplaceCommand } from "@rr0/cms"
import { cmsTestUtil } from "@rr0/cms/test"

const context = cmsTestUtil.newHtmlContext("page.html", `<p>…</p>`, "en")
await new UnitReplaceCommand().execute(context)
context.file.document.body.innerHTML
```

## Recent changes

- **0.3.106**: uses `@rr0/place` 0.6, which no longer stores what Google Maps returns.
- **0.3.104**: an approximation already told by the text ("around", "vers") is not told twice.
- **0.3.103**: the day of the week of dates before October 15, 1582 is the one of the Julian calendar.
- **0.3.102**: links between a French `index.html` and its `index_en.html` translation.
- **0.3.100**: durations in months and years are rendered; `data-unit` counts a duration in a single unit.
- **0.3.99**: sources that could not be read are no longer saved in the registry.
- **0.3.97**: terms defined by a `<dfn id="…">` can be found by the search.
- **0.3.93**: sources and notes open as native popovers.
- **0.3.90**: test utilities are exported as `@rr0/cms/test`.

See [all changes](https://github.com/RR0/cms/commits/master).

## Related packages

- [`ssg-api`](https://www.npmjs.com/package/ssg-api): the generic static site generation
- [`@rr0/data`](https://www.npmjs.com/package/@rr0/data): people, organizations, events and sources
- [`@rr0/time`](https://www.npmjs.com/package/@rr0/time): fuzzy dates, intervals and durations (EDTF)
- [`@rr0/place`](https://www.npmjs.com/package/@rr0/place): places and coordinates
- [`@rr0/lang`](https://www.npmjs.com/package/@rr0/lang): typed messages and translation

## Development

```shell
npm install
npm run build
npm test       # Some tests require a GOOGLE_MAPS_API_KEY environment variable
```

## License

MIT
