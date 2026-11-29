import { getCollection, type CollectionEntry } from 'astro:content';

type Section = CollectionEntry<'posts'>['data']['section'];

const newestFirst = (a: CollectionEntry<'posts'>, b: CollectionEntry<'posts'>) =>
	b.data.pubDate.valueOf() - a.data.pubDate.valueOf();

export const publishedPosts = async () =>
	(await getCollection('posts', ({ data }) => import.meta.env.DEV || !data.draft)).sort(newestFirst);

export const postsIn = async (section: Section) =>
	(await publishedPosts()).filter((post) => post.data.section === section);
