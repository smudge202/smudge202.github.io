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
