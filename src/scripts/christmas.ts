// Locate warm highlights on the actual garlands once per image, before cropping.
function findBulbs(image: HTMLImageElement, picture: HTMLElement) {
	const sample = document.createElement('canvas');
	const w = sample.width = image.naturalWidth;
	const h = sample.height = image.naturalHeight;
	const context = sample.getContext('2d')!;
	context.drawImage(image, 0, 0);
	const pixels = context.getImageData(0, 0, w, h).data;
	const css = getComputedStyle(picture);
	const fraction = (name: string) => parseFloat(css.getPropertyValue(name)) / 100;
	const x = fraction('--x');
	const y = fraction('--y');
	const base = fraction('--base');
	const width = fraction('--width');
	const bulbs = [];
	for (let row = Math.ceil(y * h + 40); row < base * h; row += 5) {
		const progress = (row / h - y) / (base - y);
		const radius = width * progress * 0.5;
		for (let col = Math.floor((x - radius) * w); col < (x + radius) * w; col += 3) {
			const i = 4 * (row * w + col);
			if (pixels[i] > 247 && pixels[i + 1] > 206 && pixels[i + 2] < 225) {
				bulbs.push({ x: col / w, y: row / h, progress, phase: Math.random() * 6.28 });
				col += 11;
			}
		}
	}
	return { x, y, bulbs };
}

function glowSprite() {
	const sprite = document.createElement('canvas');
	sprite.width = sprite.height = 80;
	const ctx = sprite.getContext('2d')!;
	const glow = ctx.createRadialGradient(40, 40, 0, 40, 40, 40);
	glow.addColorStop(0, '#fffde7');
	glow.addColorStop(0.09, '#ffe69c');
	glow.addColorStop(0.28, '#ffa43760');
	glow.addColorStop(1, '#ff9d2300');
	ctx.fillStyle = glow;
	ctx.fillRect(0, 0, 80, 80);
	return sprite;
}

export function animateTree(scene: HTMLElement, motion: MediaQueryList) {
	const picture = scene.querySelector<HTMLElement>('.landscape')!;
	const image = scene.querySelector('img')!;
	const canvas = scene.querySelector('canvas')!;
	const ctx = canvas.getContext('2d')!;
	const glow = glowSprite();
	let tree: ReturnType<typeof findBulbs> | undefined;
	let width = 0, height = 0, photoW = 0, photoH = 0;
	let falling = false;
	let reduced = motion.matches;
	motion.addEventListener('change', (event) => {
		reduced = event.matches;
		requestDraw();
	});
	let start = -Infinity;
	let fromStar = false;
	let frame = 0;
	let previous = 0;

	const flakes = Array.from({ length: 380 }, () => ({
		x: Math.random(), y: Math.random(), depth: Math.random() ** 2, phase: Math.random() * 6.28,
	}));

	function draw(now: number) {
		frame = 0;
		if (document.hidden) return;
		const dt = Math.min(0.05, (now - previous) / 1000);
		previous = now;
		const time = now / 1000;
		const age = (now - start) / 1000;
		ctx.clearRect(0, 0, width, height);
		if (tree && (!reduced || age < 0.6)) {
			ctx.save();
			ctx.translate((width - photoW) / 2, (height - photoH) / 2);
			ctx.globalCompositeOperation = 'lighter';
			const scale = Math.min(1.5, height / 850);
			const bulbScale = Math.min(scale, photoH / image.naturalHeight * 1.1);
			for (const bulb of tree.bulbs) {
				const twinkle = (0.5 + 0.5 * Math.sin(time * (1.5 + bulb.phase / 4) + bulb.phase)) ** 5;
				const delay = fromStar ? bulb.progress : 1 - bulb.progress;
				const wave = reduced ? 0.6 : Math.max(0, 1 - Math.abs(age - delay) * 4);
				const r = (12 + 9 * twinkle + 11 * wave) * bulbScale;
				ctx.globalAlpha = 0.45 * twinkle + 0.55 * wave;
				ctx.drawImage(glow, bulb.x * photoW - r, bulb.y * photoH - r, r * 2, r * 2);
			}
			const pulse = Math.max(0, 1 - Math.abs(age - (fromStar ? 0 : 1)) * 2);
			const radius = bulbScale * (90 + 135 * pulse);
			ctx.globalAlpha = 0.35 + 0.14 * Math.sin(time * 2) + pulse * 0.5;
			ctx.drawImage(glow, tree.x * photoW - radius, tree.y * photoH - radius, radius * 2, radius * 2);
			ctx.restore();
		}
		if (falling) {
			const count = Math.min(flakes.length, 65 + width * height / 4200);
			ctx.fillStyle = '#fff';
			for (let i = 0; i < count; i++) {
				const f = flakes[i];
				f.y = (f.y + dt * (14 + 55 * f.depth) / height) % 1;
				const sway = 18 * Math.sin(time * 0.6 + f.phase);
				const x = f.x * (width + 40) - 20 + sway;
				ctx.globalAlpha = 0.28 + 0.5 * f.depth;
				ctx.beginPath();
				ctx.arc(x, f.y * (height + 10) - 5, 0.65 + 1.65 * f.depth, 0, 2 * Math.PI);
				ctx.fill();
			}
			ctx.globalAlpha = 1;
		}
		if (falling || !reduced || age < 0.6) requestDraw();
	}

	function requestDraw() {
		if (!frame) frame = requestAnimationFrame(draw);
	}
	new ResizeObserver(() => {
		width = scene.clientWidth;
		height = scene.clientHeight;
		photoW = picture.offsetWidth;
		photoH = picture.offsetHeight;
		const dpr = Math.min(2, window.devicePixelRatio);
		canvas.width = width * dpr;
		canvas.height = height * dpr;
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		requestDraw();
	}).observe(scene);
	function load() {
		tree = findBulbs(image, picture);
		requestDraw();
	}
	image.onload = load;
	if (image.complete && image.naturalWidth) load();
	document.addEventListener('visibilitychange', requestDraw);

	return {
		snowfall(on: boolean) {
			falling = on;
			requestDraw();
		},
		sparkle(star: boolean) {
			fromStar = star;
			start = performance.now();
			requestDraw();
		},
	};
}
