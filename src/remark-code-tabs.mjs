const tabOf = (node) => node.type === 'code' && /(?:^|\s)tab="([^"]+)"/.exec(node.meta ?? '')?.[1];

const element = (tagName, properties, children) => ({
	type: 'codeTabsElement',
	data: { hName: tagName, hProperties: properties },
	children,
});

const text = (value) => ({ type: 'text', value });

const group = (blocks, id) => {
	const names = blocks.map(tabOf);
	const tabs = names.map((name, i) =>
		element('button', { type: 'button', role: 'tab', id: `${id}-tab-${i}`, ariaControls: `${id}-panel-${i}`, dataTab: name }, [text(name)]),
	);
	const panels = blocks.map((block, i) =>
		element('div', { className: ['code-tab'], role: 'tabpanel', id: `${id}-panel-${i}`, ariaLabelledby: `${id}-tab-${i}`, dataTab: names[i] }, [
			element('p', { className: ['code-tab-label'] }, [text(names[i])]),
			block,
		]),
	);
	return element('div', { className: ['code-tabs'] }, [element('div', { className: ['code-tabs-list'], role: 'tablist', hidden: true }, tabs), ...panels]);
};

const wrap = (node, counter) => {
	if (!Array.isArray(node.children)) return;
	const children = [];
	for (let i = 0; i < node.children.length; ) {
		let end = i;
		while (end < node.children.length && tabOf(node.children[end])) end++;
		if (end - i > 1) {
			children.push(group(node.children.slice(i, end), `code-tabs-${counter.next++}`));
			i = end;
		} else {
			wrap(node.children[i], counter);
			children.push(node.children[i]);
			i++;
		}
	}
	node.children = children;
};

export const remarkCodeTabs = () => (tree) => wrap(tree, { next: 0 });
