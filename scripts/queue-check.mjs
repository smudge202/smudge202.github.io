import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const postsDir = 'src/content/posts';
const days = Number(process.argv[2] ?? 7);
const minimum = Number(process.argv[3] ?? 1);
const section = process.argv[4] ?? 'dev';
const now = Date.now();
const horizon = now + days * 24 * 60 * 60 * 1000;

const queued = readdirSync(postsDir, { recursive: true })
	.filter((file) => /\.mdx?$/.test(file))
	.map((file) => {
		const source = readFileSync(join(postsDir, file), 'utf8');
		const pubDate = /^pubDate:\s*(\S+)/m.exec(source)?.[1];
		const draft = /^draft:\s*true\s*$/m.test(source);
		const postSection = /^section:\s*(\S+)/m.exec(source)?.[1] ?? 'dev';
		return { file, date: pubDate ? Date.parse(pubDate) : NaN, draft, section: postSection };
	})
	.filter(({ date, draft, section: postSection }) => !draft && postSection === section && date > now && date <= horizon);

const summary = `${queued.length} ${section} posts queued within ${days} days (want ${minimum})`;
if (queued.length >= minimum) {
	console.log(`${summary}: ${queued.map(({ file }) => file).join(', ')}`);
} else {
	console.log(`${summary}${queued.length ? `: ${queued.map(({ file }) => file).join(', ')}` : ''}`);
	process.exitCode = 1;
}
