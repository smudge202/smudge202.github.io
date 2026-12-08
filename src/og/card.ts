import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { CollectionEntry } from 'astro:content';
import { Resvg } from '@resvg/resvg-js';
import satori, { type Font } from 'satori';
import sharp from 'sharp';
import { seriesParts } from '../lib/posts';
import { series } from '../series';
import { site } from '../site.config';
import { cardSize } from './size';

const design = 2;
const tagBudget = 46;

const colours = { bg: '#15171c', ink: '#e6e4df', muted: '#a0a4ae', accent: '#f59a5b' } as const;

export interface Card {
	slug: string;
	title: string;
	kicker?: string;
	tags: string[];
}

const fitTags = (tags: string[]) => {
	const fitted: string[] = [];
	let used = 0;
	for (const tag of tags) {
		const cost = tag.length + 1 + (fitted.length ? 2 : 0);
		if (used + cost > tagBudget) break;
		fitted.push(tag);
		used += cost;
	}
	return fitted;
};

export const cardFor = async (post: CollectionEntry<'posts'>): Promise<Card> => {
	const parts = await seriesParts(post);
	const part = parts.findIndex((other) => other.id === post.id) + 1;
	const kicker = post.data.series && `// part ${part} of ${parts.length} · ${series[post.data.series].title.toLowerCase()}`;
	return { slug: post.id, title: post.data.title, kicker, tags: fitTags(post.data.tags) };
};

export const cardPath = (card: Card) => {
	const version = createHash('sha256')
		.update(JSON.stringify({ design, title: card.title, kicker: card.kicker, tags: card.tags }))
		.digest('hex')
		.slice(0, 10);
	return `/og/${card.slug}.jpg?v=${version}`;
};

const fromRoot = (...path: string[]) => readFile(join(process.cwd(), ...path));

let assets: Promise<{ fonts: Font[]; gremlin: string }> | undefined;
const loadAssets = () =>
	(assets ??= (async () => {
		const font = (file: string) => fromRoot('src', 'og', 'fonts', file);
		return {
			fonts: [
				{ name: 'Inter', data: await font('inter-latin-800-normal.woff'), weight: 800 },
				{ name: 'Inter', data: await font('inter-latin-ext-800-normal.woff'), weight: 800 },
				{ name: 'Mono', data: await font('jetbrains-mono-latin-400-normal.woff'), weight: 400 },
				{ name: 'Mono', data: await font('jetbrains-mono-latin-500-normal.woff'), weight: 500 },
			],
			gremlin: `data:image/jpeg;base64,${(await fromRoot('public', 'gremlin-512.jpg')).toString('base64')}`,
		};
	})());

type Style = Record<string, string | number>;
type Node = { type: string; props: { style?: Style; src?: string; children?: (Node | string)[] } };

const el = (type: string, style: Style, ...children: (Node | string | false | undefined)[]): Node => ({
	type,
	props: { style: { display: 'flex', ...style }, children: children.filter((child): child is Node | string => Boolean(child)) },
});

const titleSize = (title: string) => (title.length > 48 ? 52 : title.length > 34 ? 60 : 64);

const layout = (card: Card, gremlin: string): Node =>
	el(
		'div',
		{ width: cardSize.width, height: cardSize.height, position: 'relative', background: colours.bg, color: colours.ink, fontFamily: 'Inter' },
		{ type: 'img', props: { src: gremlin, style: { position: 'absolute', right: -80, top: 0, width: 630, height: 630 } } },
		el('div', {
			position: 'absolute',
			left: 0,
			top: 0,
			width: cardSize.width,
			height: cardSize.height,
			backgroundImage: `linear-gradient(90deg, ${colours.bg} 0%, ${colours.bg} 55%, rgba(21,23,28,0.6) 66%, rgba(21,23,28,0) 82%)`,
		}),
		el(
			'div',
			{ position: 'absolute', left: 0, top: 0, width: 688, height: 514, flexDirection: 'column', padding: '60px 0 56px 72px' },
			el('div', { fontFamily: 'Mono', fontSize: 26, fontWeight: 500 }, el('span', { color: colours.accent, marginRight: 12 }, '>'), site.title),
			el(
				'div',
				{ flex: 1, flexDirection: 'column', justifyContent: 'center' },
				card.kicker && el('div', { fontFamily: 'Mono', fontSize: 22, color: colours.accent, marginBottom: 18 }, card.kicker),
				el('div', { fontSize: titleSize(card.title), fontWeight: 800, lineHeight: 1.12, letterSpacing: -1, lineClamp: 4, textWrap: 'balance' }, card.title),
			),
			el(
				'div',
				{ fontFamily: 'Mono', fontSize: 22, color: colours.muted, gap: 22, height: 30, flexShrink: 0 },
				...card.tags.map((tag) => el('div', {}, `#${tag}`)),
			),
		),
	);

export const renderCard = async (card: Card) => {
	const { fonts, gremlin } = await loadAssets();
	const svg = await satori(layout(card, gremlin) as Parameters<typeof satori>[0], { ...cardSize, fonts });
	const png = new Resvg(svg, { fitTo: { mode: 'width', value: cardSize.width } }).render().asPng();
	return sharp(png).jpeg({ quality: 88, progressive: false, chromaSubsampling: '4:4:4' }).toBuffer();
};
