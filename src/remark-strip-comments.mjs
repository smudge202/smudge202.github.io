const isComment = (node) => node.type === 'html' && /^\s*<!--[\s\S]*-->\s*$/.test(node.value);

const strip = (node) => {
	if (!Array.isArray(node.children)) return;
	node.children = node.children.filter((child) => !isComment(child));
	node.children.forEach(strip);
};

export const remarkStripComments = () => strip;
