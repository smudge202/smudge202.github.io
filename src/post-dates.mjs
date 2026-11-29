import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const frontMatterDate = (source, key) => {
	const value = new RegExp(`^${key}:\\s*(\\S+)`, 'm').exec(source)?.[1];
	return value ? new Date(value) : undefined;
};

export const postLastModified = (directory = 'src/content/posts') =>
	Object.fromEntries(
		readdirSync(directory)
			.filter((file) => /\.mdx?$/.test(file))
			.map((file) => {
				const source = readFileSync(join(directory, file), 'utf8');
				const draft = /^draft:\s*true\s*$/m.test(source);
				const date = frontMatterDate(source, 'updatedDate') ?? frontMatterDate(source, 'pubDate');
				return [file.replace(/\.mdx?$/, ''), draft ? undefined : date];
			})
			.filter(([, date]) => date && !Number.isNaN(date.valueOf()) && date.valueOf() <= Date.now()),
	);
