# blog.devbot.net

Source for [blog.devbot.net](https://blog.devbot.net), built with [Astro](https://astro.build) and
deployed to GitHub Pages by `.github/workflows/deploy.yml` on every push to `master`.

## Running it

Needs the Node version in `.nvmrc` or later.

```sh
npm ci
npm run dev      # http://localhost:4321
npm run check    # type and content-schema check
npm run build    # static site in dist/
```

## Content

| Folder | What | Where it shows |
|---|---|---|
| `src/content/posts/` | Current posts. `section: dev` (default), `personal` or `clean-space`. `draft: true` hides a post from the build | Dev posts on the home page and in `/feed.xml`; personal posts on `/personal/`. Every post at `/<file-name>/` |
| `src/content/archive/` | Posts from 2015–2019, kept so old links still work | At their original `/<slug>/` URL with an "archived" banner, `noindex`, out of the sitemap, no comments. Set `update:` to link a rewritten version |
| `drafts/` | Unfinished drafts from the old blog | Not built |

A post goes live when its `pubDate` arrives, so a post can be committed ahead and dated for a
future day. The deploy workflow also runs daily at 07:00 UTC to publish whatever is due. On
Sundays it opens a "Fewer than two posts queued for the coming week" issue when fewer than two
`dev` posts are dated within the following seven days; other sections keep their own cadence and
are not counted. `node scripts/queue-check.mjs 7 2` runs the same check locally, and a third
argument checks another section (`node scripts/queue-check.mjs 14 1 clean-space`). `npm run dev` shows future and draft posts.

A post that is still `draft: true` or dated in the future is a **preview**: it is built at its usual `/<slug>/` URL so the link can be shared for review, but it carries `noindex`, a "not yet published" banner and no comments, and it stays off the home page, the feed and the sitemap. Anyone with the link can read it, and the repository is public anyway, so anything nobody should see belongs outside `src/content/posts`. HTML comments in posts are stripped from the built pages.

A link to a post that isn't live yet builds as plain text, and becomes a link on the first build after that post goes live. Where the sentence only makes sense with the link, give the alternative wording:

```md
I published it <!-- live:some-post -->and [told the story](/some-post/)<!-- else -->in October<!-- end -->.
```

Put a marker inline mid-paragraph, or on a line of its own with blank lines around it to swap whole paragraphs; never at the start of a paragraph line. Previews show the live wording. An internal link to anything that isn't a post, an archived post, a tag or a page fails the build (archived posts only warn).

Each tag that has a live post gets a page at `/tags/<tag>/`, and the tags on a post link to it.

A post's URL is its file name, so a new post's slug must not reuse an archived one. Adding a file
to `src/content/archive/` also means adding its path to `src/archived-paths.mjs`, which keeps it out
of the sitemap.

## Link cards

Every post, previews included, gets a 1200×630 JPEG link card at `/og/<slug>.jpg`, rendered at
build time from its title, series part and tags by `src/og/card.ts` (satori, resvg, sharp). Posts
use it for `og:image`, the `summary_large_image` Twitter card and the JSON-LD image; archived posts
and the other pages keep `gremlin-512.jpg` as a `summary` card. The fonts are committed under
`src/og/fonts/` because satori can't read system fonts or woff2. The card URL carries a hash of its
content (`?v=…`), so a changed title or series count gets a new URL that social sites re-fetch. Bump
`design` in `card.ts` after changing the layout so every URL changes with it. The gremlin comes from
`public/gremlin-512.jpg`; a larger source image renders sharper.

## Configuration

`src/site.config.ts` holds the site name, links, the giscus IDs and the Cloudflare Web Analytics
token. Comments and analytics render only once their values are filled in.
