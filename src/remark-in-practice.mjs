const heading = 'In practice';

const textOf = (node) => (node.type === 'text' ? node.value : (node.children ?? []).map(textOf).join(''));

const isSectionEnd = (node) => node.type === 'heading' && node.depth <= 2;

const summary = () => ({
	type: 'inPracticeSummary',
	data: { hName: 'summary' },
	children: [
		{ type: 'strong', children: [{ type: 'text', value: `${heading}:` }] },
		{ type: 'text', value: ' the nuts and bolts, for anyone who wants to get their hands dirty' },
	],
});

export const remarkInPractice = () => (tree) => {
	const start = tree.children.findIndex((node) => node.type === 'heading' && node.depth === 2 && textOf(node).trim() === heading);
	if (start === -1) return;
	let end = start + 1;
	while (end < tree.children.length && !isSectionEnd(tree.children[end])) end++;
	const details = {
		type: 'inPractice',
		data: { hName: 'details', hProperties: { className: ['in-practice'], id: 'in-practice' } },
		children: [summary(), ...tree.children.slice(start + 1, end)],
	};
	tree.children.splice(start, end - start, details);
};
