import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import { unified } from '@astrojs/markdown-remark';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { archivedPaths } from './src/archived-paths.mjs';
import { postLastModified } from './src/post-dates.mjs';

const lastModified = postLastModified();
const postDates = Object.values(lastModified).map((date) => date.valueOf());
const newestPost = postDates.length ? new Date(Math.max(...postDates)) : undefined;
const slugOf = (url) => new URL(url).pathname.replace(/^\/|\/$/g, '');

export default defineConfig({
	site: 'https://blog.devbot.net',
	trailingSlash: 'always',
	integrations: [
		mdx(),
		sitemap({
			filter: (page) => !archivedPaths.some((path) => page.endsWith(path)),
			serialize: (item) => {
				const slug = slugOf(item.url);
				const date = slug === '' ? newestPost : lastModified[slug];
				return date ? { ...item, lastmod: date.toISOString() } : item;
			},
		}),
	],
	markdown: {
		processor: unified({
			remarkPlugins: [remarkMath],
			rehypePlugins: [rehypeKatex],
		}),
		shikiConfig: {
			themes: { light: 'github-light', dark: 'github-dark' },
		},
	},
});
