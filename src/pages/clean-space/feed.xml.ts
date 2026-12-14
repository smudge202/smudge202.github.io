import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { postsIn } from '../../lib/posts';
import { areas } from '../../areas';
import { site } from '../../site.config';

export async function GET(context: APIContext) {
	const area = areas['clean-space'];
	const posts = await postsIn('clean-space');
	return rss({
		title: `${area.title} - ${site.title}`,
		description: area.description,
		site: context.site!,
		items: posts.map((post) => ({
			title: post.data.title,
			description: post.data.description,
			pubDate: post.data.pubDate,
			link: `/${post.id}/`,
		})),
	});
}
