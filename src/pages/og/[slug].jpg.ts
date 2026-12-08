import type { APIRoute, GetStaticPaths } from 'astro';
import { allPosts } from '../../lib/posts';
import { cardFor, renderCard, type Card } from '../../og/card';

export const getStaticPaths = (async () =>
	Promise.all(
		(await allPosts()).map(async (post) => ({
			params: { slug: post.id },
			props: { card: await cardFor(post) },
		})),
	)) satisfies GetStaticPaths;

export const GET: APIRoute<{ card: Card }> = async ({ props }) =>
	new Response(new Uint8Array(await renderCard(props.card)), { headers: { 'Content-Type': 'image/jpeg' } });
