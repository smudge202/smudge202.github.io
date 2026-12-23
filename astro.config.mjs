import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import { unified } from '@astrojs/markdown-remark';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { archivedPaths } from './src/archived-paths.mjs';
import { postLastModified, previewPaths } from './src/post-dates.mjs';
import { remarkStripComments } from './src/remark-strip-comments.mjs';
import { remarkLiveLinks } from './src/remark-live-links.mjs';
import { remarkCodeTabs } from './src/remark-code-tabs.mjs';
import { remarkInPractice } from './src/remark-in-practice.mjs';
import { remarkWorkbenchCaptions } from './src/remark-workbench-captions.mjs';

const lastModified = postLastModified();
const hiddenFromSitemap = [...archivedPaths, ...previewPaths()];
const postDates = Object.values(lastModified).map((date) => date.valueOf());
const newestPost = postDates.length ? new Date(Math.max(...postDates)) : undefined;
const slugOf = (url) => new URL(url).pathname.replace(/^\/|\/$/g, '');

export default defineConfig({
	site: 'https://blog.devbot.net',
	trailingSlash: 'always',
	integrations: [
		mdx(),
		sitemap({
			filter: (page) => !hiddenFromSitemap.some((path) => page.endsWith(path)),
			serialize: (item) => {
				const slug = slugOf(item.url);
				const date = slug === '' ? newestPost : lastModified[slug];
				return date ? { ...item, lastmod: date.toISOString() } : item;
			},
		}),
	],
	markdown: {
		processor: unified({
			remarkPlugins: [remarkLiveLinks, remarkStripComments, remarkCodeTabs, remarkInPractice, remarkWorkbenchCaptions, remarkMath],
			rehypePlugins: [rehypeKatex],
		}),
		shikiConfig: {
			themes: { light: 'github-light', dark: 'github-dark' },
		},
	},
});
