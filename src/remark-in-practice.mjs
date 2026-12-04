const heading = 'In practice';

const textOf = (node) => (node.type === 'text' ? node.value : (node.children ?? []).map(textOf).join(''));

const isSectionEnd = (node) => node.type === 'heading' && node.depth <= 2;

const subjectOf = (node) => {
	if (node.type !== 'heading' || node.depth !== 2) return undefined;
	const text = textOf(node).trim();
	if (text === heading) return '';
	if (text.startsWith(`${heading}:`)) return text.slice(heading.length + 1).trim();
	return undefined;
};

const slug = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const summary = (subject) => ({
	type: 'inPracticeSummary',
	data: { hName: 'summary' },
	children: [
		{ type: 'strong', children: [{ type: 'text', value: subject ? `${heading}, with ${subject}:` : `${heading}:` }] },
		{ type: 'text', value: ' the nuts and bolts, for anyone who wants to get their hands dirty' },
	],
});

export const remarkInPractice = () => (tree) => {
	for (let start = tree.children.length - 1; start >= 0; start--) {
		const subject = subjectOf(tree.children[start]);
		if (subject === undefined) continue;
		let end = start + 1;
		while (end < tree.children.length && !isSectionEnd(tree.children[end])) end++;
		const details = {
			type: 'inPractice',
			data: { hName: 'details', hProperties: { className: ['in-practice'], id: subject ? `in-practice-${slug(subject)}` : 'in-practice' } },
			children: [summary(subject), ...tree.children.slice(start + 1, end)],
		};
		tree.children.splice(start, end - start, details);
	}
};
