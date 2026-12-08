import { getCollection, type CollectionEntry } from 'astro:content';

type Post = CollectionEntry<'posts'>;
type Section = Post['data']['section'];

const newestFirst = (a: Post, b: Post) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf();

export const isLive = ({ data }: Post) => !data.draft && data.pubDate.valueOf() <= Date.now();

export const allPosts = async () => (await getCollection('posts')).sort(newestFirst);

export const publishedPosts = async () =>
	(await getCollection('posts', (post) => import.meta.env.DEV || isLive(post))).sort(newestFirst);

export const postsIn = async (section: Section) =>
	(await publishedPosts()).filter((post) => post.data.section === section);

export const seriesParts = async (post: Post) =>
	post.data.series
		? (await getCollection('posts', (other) => other.data.series === post.data.series && (import.meta.env.DEV || !other.data.draft || other.id === post.id))).sort(
				(a, b) => a.data.pubDate.valueOf() - b.data.pubDate.valueOf(),
			)
		: [];

export const relatedPosts = async (post: Post, limit = 3) => {
	const tags = new Set(post.data.tags);
	const inSameSeries = (other: Post) => post.data.series !== undefined && other.data.series === post.data.series;
	return (await publishedPosts())
		.filter((other) => other.id !== post.id && other.data.section === post.data.section && !inSameSeries(other))
		.map((other) => ({ other, shared: other.data.tags.filter((tag) => tags.has(tag)).length }))
		.filter(({ shared }) => shared > 0)
		.sort((a, b) => b.shared - a.shared)
		.slice(0, limit)
		.map(({ other }) => other);
};
