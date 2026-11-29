import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const postsDir = 'src/content/posts';
const days = Number(process.argv[2] ?? 7);
const now = Date.now();
const horizon = now + days * 24 * 60 * 60 * 1000;

const queued = readdirSync(postsDir, { recursive: true })
	.filter((file) => /\.mdx?$/.test(file))
	.map((file) => {
		const source = readFileSync(join(postsDir, file), 'utf8');
		const pubDate = /^pubDate:\s*(\S+)/m.exec(source)?.[1];
		const draft = /^draft:\s*true\s*$/m.test(source);
		return { file, date: pubDate ? Date.parse(pubDate) : NaN, draft };
	})
	.filter(({ date, draft }) => !draft && date > now && date <= horizon);

if (queued.length > 0) {
	console.log(`Queued within ${days} days: ${queued.map(({ file }) => file).join(', ')}`);
} else {
	console.log(`Nothing queued within ${days} days.`);
	process.exitCode = 1;
}
