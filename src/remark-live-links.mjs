import { basename, dirname } from 'node:path';
import { archivedPaths } from './archived-paths.mjs';
import { postIndex } from './post-dates.mjs';

const pages = new Set(['/', '/about/', '/personal/', '/feed.xml']);
const opening = /^<!--\s*live:([a-z0-9-]+)\s*-->$/;
const otherwise = /^<!--\s*else\s*-->$/;
const closing = /^<!--\s*end\s*-->$/;
const marker = /<!--\s*(live:[a-z0-9-]+|else|end)\s*-->/;

const loadSite = () => {
	const posts = postIndex();
	const liveTags = new Set(posts.filter(({ live }) => live).flatMap(({ tags }) => tags));
	return {
		posts: new Map(posts.map((post) => [post.slug, post])),
		archived: new Set(archivedPaths.map((path) => path.replace(/\//g, ''))),
		liveTags,
		anyTags: new Set(posts.flatMap(({ tags }) => tags)),
	};
};

const linkState = (site, url) => {
	const path = url.replace(/[?#].*$/, '');
	if (pages.has(path)) return 'live';
	const post = /^\/([a-z0-9-]+)\/$/.exec(path);
	if (post) {
		if (site.archived.has(post[1])) return 'live';
		const entry = site.posts.get(post[1]);
		if (entry) return entry.live ? 'live' : 'pending';
	}
	const tag = /^\/tags\/([^/]+)\/$/.exec(path);
	if (tag) {
		if (site.liveTags.has(tag[1])) return 'live';
		if (site.anyTags.has(tag[1])) return 'pending';
	}
	return 'unknown';
};

const pickBranches = (children, site, showAll, where) => {
	const result = [];
	for (let i = 0; i < children.length; i++) {
		const node = children[i];
		const open = node.type === 'html' ? opening.exec(node.value.trim()) : null;
		if (!open) {
			if (node.type === 'html' && marker.test(node.value) && !opening.test(node.value.trim()))
				throw new Error(`${where}: a live-link marker must sit alone, either inline mid-paragraph or on its own line with blank lines around it: ${node.value.trim()}`);
			result.push(node);
			continue;
		}
		const state = linkState(site, `/${open[1]}/`);
		if (state === 'unknown') throw new Error(`${where}: <!-- live:${open[1]} --> names a post that does not exist`);
		const live = [];
		const fallback = [];
		let branch = live;
		let closed = false;
		for (i++; i < children.length; i++) {
			const inner = children[i];
			const value = inner.type === 'html' ? inner.value.trim() : '';
			if (otherwise.test(value)) branch = fallback;
			else if (closing.test(value)) {
				closed = true;
				break;
			} else if (opening.test(value)) throw new Error(`${where}: live-link blocks cannot nest`);
			else branch.push(inner);
		}
		if (!closed) throw new Error(`${where}: <!-- live:${open[1]} --> has no matching <!-- end -->`);
		result.push(...(showAll || state === 'live' ? live : fallback));
	}
	return result;
};

const transform = (node, site, showAll, where, archived) => {
	if (!Array.isArray(node.children)) return;
	node.children = pickBranches(node.children, site, showAll, where).flatMap((child) => {
		if (child.type === 'link' && child.url.startsWith('/')) {
			const state = linkState(site, child.url);
			if (state === 'unknown') {
				const message = `${where}: link to ${child.url} matches no post, archived post, tag or page`;
				if (!archived) throw new Error(message);
				console.warn(`[live-links] ${message}`);
			}
			if (state === 'pending' && !showAll) {
				child.children.forEach((grandchild) => transform(grandchild, site, showAll, where, archived));
				return child.children;
			}
		}
		transform(child, site, showAll, where, archived);
		return [child];
	});
};

export const remarkLiveLinks = () => (tree, file) => {
	const path = file.path ?? file.history?.[0] ?? '';
	const site = loadSite();
	const slug = basename(path).replace(/\.mdx?$/, '');
	const isPost = basename(dirname(path)) === 'posts';
	const showAll = isPost && site.posts.get(slug)?.live === false;
	transform(tree, site, showAll, basename(path), basename(dirname(path)) === 'archive');
};
