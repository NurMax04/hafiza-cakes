/* Ягоды поштучно: раскладываются рядами, размер подстраивается под количество */
import { calm } from "../core/util.js";
import { S, L } from "../core/state.js";
import { wake } from "../engine/loop.js";
import { box, drop } from "./layer.js";

let berries = [];

export function clearBerries() {
	berries.forEach(drop);
	berries = [];
}

export function pile() {
	const { st, phone, VW, VH } = S;
	const n = st.dark + st.white, order = [];
	for (let k = 0; k < n; k++) order.push(Math.floor(((k + 1) * st.dark) / n) > Math.floor((k * st.dark) / n) ? "dark" : "white");
	const W = phone ? VW * 0.86 : L.rx * 2.1, H = phone ? L.h - 110 : VH * 0.66, cap = L.S * 0.52;
	let best = { s: 0 };
	for (let c = 1; c <= n; c++) {
		const r = Math.ceil(n / c), s = Math.min(cap, W / ((c - 1) * 0.84 + 1.3), H / ((r - 1) * 0.74 + 1.2));
		if (s > best.s + 0.01) best = { s, c, r };
	}
	const pool = { dark: berries.filter(b => b.k === "dark"), white: berries.filter(b => b.k === "white") }, next = [];
	let fresh = 0;
	order.forEach((k, i) => {
		let e = pool[k].shift();
		const isNew = !e;
		if (isNew) {
			e = document.createElement("div");
			e.className = "bit berry";
			e.k = k;
			const g = new Image();
			g.src = `img/bits/${k}.webp`;
			e.append(g);
			box.append(e);
			const r = (Math.random() - 0.5) * 30, m = Math.random() < 0.5 ? -1 : 1;
			g.style.transform = `scaleX(${m}) rotate(${r}deg)`;
			if (!calm) {
				g.animate(
					[
						{ translate: `0 ${-VH * 0.6}px` },
						{ translate: "0 0", offset: 0.6, easing: "ease-out" },
						{ translate: "0 -18px", offset: 0.78, easing: "ease-in" },
						{ translate: "0 0" },
					],
					{ duration: 620, delay: Math.min(fresh++ * 35, 700), easing: "ease-in", fill: "backwards" },
				);
			}
		}
		const row = Math.floor(i / best.c), col = i % best.c, len = Math.min(best.c, n - row * best.c), s = best.s;
		e.q = {
			x: L.cx + (col - (len - 1) / 2) * s * 0.84 + (row % 2 ? s * 0.16 : -s * 0.16) * (best.r > 1 ? 1 : 0),
			y: (phone ? 64 + H / 2 : L.cy) + (row - (best.r - 1) / 2) * s * 0.74,
			s,
			z: row * 10 + (col % 10),
		};
		next.push(e);
	});
	[...pool.dark, ...pool.white].forEach(drop);
	berries = next;
	berries.forEach(e => {
		const q = e.q, w = q.s * (e.k === "dark" ? 0.88 : 0.7);
		e.style.width = w + "px";
		e.style.transform = `translate(${q.x - w / 2}px,${q.y - q.s / 2}px)`;
		e.style.zIndex = q.z;
	});
	wake();
}
