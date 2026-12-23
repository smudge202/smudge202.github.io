const folder = '/assets/clean-space/';
const caption = 'From the Clean Space developer workbench, not the game itself.';

const isCapture = (node) => node.type === 'paragraph' && node.children.length === 1 && node.children[0].type === 'image' && node.children[0].url.includes(folder);

const figcaption = () => ({
	type: 'workbenchCaption',
	data: { hName: 'figcaption' },
	children: [{ type: 'text', value: caption }],
});

const figure = (capture) => ({
	type: 'workbenchCapture',
	data: { hName: 'figure', hProperties: { className: ['workbench-capture'] } },
	children: [capture.children[0], figcaption()],
});

const captionCaptures = (node) => {
	if (!node.children) return;
	node.children = node.children.map((child) => (isCapture(child) ? figure(child) : child));
	node.children.forEach(captionCaptures);
};

export const remarkWorkbenchCaptions = () => captionCaptures;
