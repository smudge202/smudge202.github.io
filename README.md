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
posts are dated within the following seven days. `node scripts/queue-check.mjs 7 2` runs the same
check locally. `npm run dev` shows future and draft posts.

A post that is still `draft: true` or dated in the future is a **preview**: it is built at its usual `/<slug>/` URL so the link can be shared for review, but it carries `noindex`, a "not yet published" banner and no comments, and it stays off the home page, the feed and the sitemap. Anyone with the link can read it, and the repository is public anyway, so anything nobody should see belongs outside `src/content/posts`. HTML comments in posts are stripped from the built pages.

A post's URL is its file name, so a new post's slug must not reuse an archived one. Adding a file
to `src/content/archive/` also means adding its path to `src/archived-paths.mjs`, which keeps it out
of the sitemap.

## Configuration

`src/site.config.ts` holds the site name, links, the giscus IDs and the Cloudflare Web Analytics
token. Comments and analytics render only once their values are filled in.
