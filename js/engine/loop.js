/* Главный цикл: кадр за кадром двигает пружины и расставляет картинки */
import { clamp, mix, mod, TAU, calm } from "../core/util.js";
import { S, L } from "../core/state.js";
import { ticks } from "../core/dom.js";
import { pos, open, ring, size } from "./spring.js";
import { path, PT } from "./layout.js";
import { paint, settleTint } from "./background.js";
import { deco } from "../decor/decor.js";
import { setCur, announce } from "../home/names.js";
import { rest } from "../home/preload.js";
import { finishClose } from "../detail/card.js";

let raf = 0, last = 0;

/* разбудить цикл: сам засыпает, когда всё остановилось */
export function wake() {
	if (!raf) {
		last = 0;
		raf = requestAnimationFrame(frame);
	}
}

function frame(t) {
	const dt = Math.min(0.05, last ? (t - last) / 1000 : 0.016), n = Math.ceil(dt / 0.008), h = dt / n;
	last = t;
	if (calm) {
		open.jump(open.to);
		ring.jump(ring.to);
		size.jump(size.to);
		if (!S.free && !S.hold) pos.jump(pos.to);
	} else {
		for (let i = 0; i < n; i++) {
			if (open.busy) open.step(h);
			if (ring.busy) ring.step(h);
			if (size.busy) size.step(h);
			if (!S.free && !S.hold && pos.busy) pos.step(h);
		}
	}
	draw();
	if (S.free || open.busy || ring.busy || size.busy || (!S.hold && pos.busy) || (S.drag && S.drag.moved)) {
		raf = requestAnimationFrame(frame);
	} else {
		raf = 0;
		if (!open.to && S.opened) finishClose();
		if (!S.hold) {
			settleTint();
			announce();
			rest();
		}
	}
}

const QA = {}, QB = {};

/* расставить все картинки по текущим значениям пружин */
function draw() {
	const { cakes, variants, opened, VW, VH } = S;
	const o = clamp(open.v, 0, 1.06), lean = clamp(pos.s * 0.9, -9, 9), shelf = opened && opened.shelf, N = S.N;
	const fade = N < 5 ? 2.4 : 1; // позиций мало: соседи видны полностью и тают только у самого края
	if (!S.hold) {
		for (let i = 0; i < cakes.length; i++) {
			const d = mod(i - pos.v + N / 2, N) - N / 2;
			const mine = opened && i === opened.i;
			const seated = opened && (shelf ? i < opened.M : mine && opened.M);
			let a = clamp((Math.min(4, N / 2) - Math.abs(d)) * fade, 0, 1);
			if (!seated && !mine) a *= clamp(1 - o * 1.7, 0, 1);
			if (a <= 0.01 && !seated) {
				cakes[i].put(0, 0, 0, 0, 0, 0);
				continue;
			}
			path(clamp(d * (mine || seated ? 1 : 1 + o * 0.8), -4, 4));
			let x = PT[0] * VW, y = PT[1] * VH, s = PT[2] * L.home, r = PT[3] + lean * (1 - o), z = 30 - Math.round(Math.abs(d) * 4);
			if (seated) {
				const q = seat(shelf ? i : opened.home, 0, QA);
				x = mix(x, q.x, o);
				y = mix(y, q.y, o);
				s = mix(s, q.s * q.grow, o);
				r *= 1 - o;
				z = o > 0.5 ? q.z : shelf ? z : 40;
				a = Math.max(a, clamp(o, 0, 1));
			} else if (mine) {
				x = mix(x, L.cx, o);
				y = mix(y, L.cy, o);
				s = mix(s, L.S * 0.7, o);
				a = clamp(1 - o * 1.5, 0, 1);
			}
			cakes[i].put(x, y, s, r, z, a);
		}
	}
	if (variants.length) {
		// остальные варианты выезжают из-за главного
		const k = clamp(o * 1.15 - 0.1, 0, 1), a = clamp(o * 2.4 - 0.5, 0, 1), f = seat(opened.home, 0, QB);
		for (const v of variants) {
			const q = seat(v.idx, (1 - o) * 1.3, QA);
			v.put(mix(f.x, q.x, k), mix(f.y, q.y, k), q.s * q.grow * mix(0.45, 1, k), 0, q.z, a);
		}
	}
	if (opened) deco(o);
	paint();
	if (o < 0.99) {
		const x = mod(L.tape / 2 - pos.v * 72, 72);
		ticks.style.transform = `translate3d(${x.toFixed(1)}px,0,0)`;
	}
	const n = mod(Math.round(pos.v), N);
	if (n !== S.cur) setCur(n);
}

/* место варианта idx на поворотном круге */
function seat(idx, extra, q) {
	const M = S.opened.M, a = ((idx - ring.v + extra) * TAU) / M, depth = (Math.cos(a) + 1) / 2;
	q.x = L.cx + Math.sin(a) * L.rx;
	q.y = L.cy - L.up * Math.pow(1 - depth, 1.5);
	q.s = (0.25 + 0.75 * Math.pow(depth, M > 4 ? 3.6 : 2.4)) * L.S * 1.06;
	q.grow = mix(1, size.v, depth * depth);
	q.z = 20 + Math.round(depth * 30);
	return q;
}
