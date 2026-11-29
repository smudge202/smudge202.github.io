import { getCollection, type CollectionEntry } from 'astro:content';

type Section = CollectionEntry<'posts'>['data']['section'];

const newestFirst = (a: CollectionEntry<'posts'>, b: CollectionEntry<'posts'>) =>
	b.data.pubDate.valueOf() - a.data.pubDate.valueOf();

const isLive = ({ data }: CollectionEntry<'posts'>) => !data.draft && data.pubDate.valueOf() <= Date.now();

export const publishedPosts = async () =>
	(await getCollection('posts', (post) => import.meta.env.DEV || isLive(post))).sort(newestFirst);

export const postsIn = async (section: Section) =>
	(await publishedPosts()).filter((post) => post.data.section === section);
