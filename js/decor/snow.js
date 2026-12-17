/* Снег: один холст на весь экран и пара десятков снежинок.
   Снежинки нарисованы заранее маленькими картинками, каждый кадр они только сдвигаются:
   стираем и рисуем лишь маленькие квадраты вокруг каждой, а не весь экран.
   CSS-анимацию тут брать нельзя: браузер пересчитывает каждую анимированную снежинку на главном потоке
   в каждом кадре, и на слабом телефоне это забирает те самые 16 мс на кадр (замерено). */
import { calm, clamp } from "../core/util.js";

const RADII = [2.2, 3.4, 5, 7.5]; // размеры снежинок в css-пикселях
const SHARE = [0.4, 0.7, 0.9, 1]; // доля каждого размера: больше мелких, мало крупных
const SPEED = [[28, 40], [38, 52], [52, 70], [70, 95]]; // скорость падения, px/с: крупные ближе, значит быстрее
const ALPHA = [0.95, 0.85, 0.72, 0.6];

const cv = document.querySelector(".snow");
const ctx = cv && cv.getContext("2d");
const rnd = (a, b) => a + Math.random() * (b - a);

let W = 0, H = 0, k = 1, big = 1, sprites = [], flakes = [], last = 0, count = 0;

/* мягкий белый круг: рисуется один раз на каждый размер */
function bake() {
	sprites = RADII.map(r => {
		const R = r * big * k, size = Math.ceil(R * 2) + 2, c = document.createElement("canvas");
		c.width = c.height = size;
		const g = c.getContext("2d"), m = size / 2, grad = g.createRadialGradient(m, m, 0, m, m, R);
		grad.addColorStop(0, "#fff");
		grad.addColorStop(0.55, "#fff");
		grad.addColorStop(0.78, "rgba(255,255,255,0.7)");
		grad.addColorStop(1, "rgba(255,255,255,0)");
		g.fillStyle = grad;
		g.fillRect(0, 0, size, size);
		return c;
	});
}

function spawn(i, anywhere) {
	const p = Math.random(), s = SHARE.findIndex(v => p <= v), [v0, v1] = SPEED[s];
	return {
		s, x0: ((i + Math.random()) / count) * W, y: anywhere ? rnd(-20, H) : -20, vy: rnd(v0, v1) * big,
		amp: rnd(6, 22), freq: rnd(0.6, 1.4), phase: rnd(0, 6.28), a: ALPHA[s], px: 0, py: 0, on: false,
	};
}

function fit() {
	W = innerWidth;
	H = innerHeight;
	k = Math.min(window.devicePixelRatio || 1, 1.5); // снежинки мягкие, полное разрешение экрана им не нужно
	big = W > 900 ? 1.35 : 1;
	cv.width = Math.round(W * k);
	cv.height = Math.round(H * k);
	bake();
	count = W > 900 ? 44 : 26;
	flakes = Array.from({ length: count }, (_, i) => spawn(i, true));
}

function frame(t) {
	requestAnimationFrame(frame);
	const dt = clamp(last ? (t - last) / 1000 : 0.016, 0, 0.05), now = t / 1000;
	last = t;
	/* сначала стираем всё старое, потом рисуем новое: так снежинки не стирают друг друга */
	for (const f of flakes) {
		if (!f.on) continue;
		const sp = sprites[f.s];
		ctx.clearRect(f.px - 1, f.py - 1, sp.width + 2, sp.height + 2);
	}
	for (let i = 0; i < flakes.length; i++) {
		let f = flakes[i];
		f.y += f.vy * dt;
		if (f.y > H + 20) f = flakes[i] = spawn(i, false);
		const sp = sprites[f.s], x = (f.x0 + Math.sin(f.phase + now * f.freq) * f.amp) * k, y = f.y * k;
		f.px = Math.floor(x - sp.width / 2);
		f.py = Math.floor(y - sp.height / 2);
		f.on = true;
		ctx.globalAlpha = f.a;
		ctx.drawImage(sp, f.px, f.py);
	}
}

export function initSnow() {
	if (calm || !ctx) return;
	fit();
	addEventListener("resize", fit);
	requestAnimationFrame(frame);
}
