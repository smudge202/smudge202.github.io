import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const frontMatterDate = (source, key) => {
	const value = new RegExp(`^${key}:\\s*(\\S+)`, 'm').exec(source)?.[1];
	return value ? new Date(value) : undefined;
};

const readPosts = (directory) =>
	readdirSync(directory)
		.filter((file) => /\.mdx?$/.test(file))
		.map((file) => {
			const source = readFileSync(join(directory, file), 'utf8');
			const pubDate = frontMatterDate(source, 'pubDate');
			const draft = /^draft:\s*true\s*$/m.test(source);
			return {
				slug: file.replace(/\.mdx?$/, ''),
				lastModified: frontMatterDate(source, 'updatedDate') ?? pubDate,
				live: !draft && pubDate !== undefined && pubDate.valueOf() <= Date.now(),
				tags: frontMatterList(source, 'tags'),
			};
		});

const frontMatterList = (source, key) =>
	(new RegExp(`^${key}:\\s*\\[(.*)\\]\\s*$`, 'm').exec(source)?.[1] ?? '')
		.split(',')
		.map((value) => value.trim().replace(/^['"]|['"]$/g, ''))
		.filter(Boolean);

export const postIndex = (directory = 'src/content/posts') => readPosts(directory);

export const postLastModified = (directory = 'src/content/posts') =>
	Object.fromEntries(
		readPosts(directory)
			.filter(({ live, lastModified }) => live && lastModified && !Number.isNaN(lastModified.valueOf()))
			.map(({ slug, lastModified }) => [slug, lastModified]),
	);

export const previewPaths = (directory = 'src/content/posts') =>
	readPosts(directory)
		.filter(({ live }) => !live)
		.map(({ slug }) => `/${slug}/`);
