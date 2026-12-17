import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { seriesIds } from './series';

const posts = defineCollection({
	loader: glob({ base: './src/content/posts', pattern: '**/*.{md,mdx}' }),
	schema: z.object({
		title: z.string(),
		searchTitle: z.string().max(60).optional(),
		description: z.string(),
		pubDate: z.coerce.date(),
		updatedDate: z.coerce.date().optional(),
		tags: z.array(z.string()).default([]),
		section: z.enum(['dev', 'personal', 'clean-space']).default('dev'),
		series: z.enum(seriesIds).optional(),
		draft: z.boolean().default(false),
		math: z.boolean().default(false),
	}),
});

const archive = defineCollection({
	loader: glob({ base: './src/content/archive', pattern: '**/*.md' }),
	schema: z.object({
		title: z.string(),
		pubDate: z.coerce.date(),
		tags: z.array(z.string()).default([]),
		math: z.boolean().default(false),
		update: z.string().optional(),
	}),
});

export const collections = { posts, archive };
