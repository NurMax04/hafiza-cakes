/* Раскладка: где стоит каждая картинка на рулетке и какого размера круг */
import { clamp } from "../core/util.js";
import { S, L } from "../core/state.js";
import { tape } from "../core/dom.js";
import { wake } from "./loop.js";
import { refit } from "../home/names.js";
import { pile } from "../decor/berries.js";

/* путь рулетки: d, это расстояние от центра в позициях.
   [x от ширины, y от высоты, масштаб, наклон] */
const PATH = {
	wide: {
		"-4": [-0.14, 1.2, 0.1, -20], "-3": [-0.03, 1.06, 0.15, -18], "-2": [0.115, 0.885, 0.25, -13], "-1": [0.268, 0.735, 0.43, -8],
		0: [0.505, 0.455, 1, 0],
		1: [0.742, 0.265, 0.47, 5], 2: [0.892, 0.222, 0.28, 8], 3: [1.0, 0.245, 0.17, 10], 4: [1.14, 0.3, 0.1, 12],
	},
	phone: {
		"-4": [-0.9, 1, 0.1, -18], "-3": [-0.6, 0.92, 0.14, -16], "-2": [-0.2, 0.82, 0.24, -13], "-1": [0.14, 0.705, 0.4, -9],
		0: [0.5, 0.525, 1, 0],
		1: [0.865, 0.35, 0.4, 7], 2: [1.16, 0.3, 0.26, 9], 3: [1.5, 0.28, 0.16, 10], 4: [1.8, 0.28, 0.1, 12],
	},
};

/* один массив на все вызовы, чтобы не мусорить в памяти каждый кадр */
export const PT = [0, 0, 0, 0];

/* плавная кривая через точки PATH (Catmull-Rom), результат кладёт в PT */
export function path(d) {
	const P = S.phone ? PATH.phone : PATH.wide;
	const i = clamp(Math.floor(d), -4, 3), t = clamp(d - i, 0, 1), t2 = t * t, t3 = t2 * t;
	const p0 = P[Math.max(i - 1, -4)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(i + 2, 4)];
	for (let k = 0; k < 4; k++) {
		PT[k] = 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t3);
	}
	return PT;
}

/* размеры круга под текущее окно; вызывается при старте и при изменении размера */
export function layout() {
	const VW = (S.VW = innerWidth), VH = (S.VH = innerHeight);
	const phone = (S.phone = VW <= 900);
	if (phone) {
		const h = Math.min(VH * 0.54, VW >= 600 && VH >= 900 ? 600 : 460);
		Object.assign(L, {
			home: Math.min(VW * 0.72, VH * 0.34), S: Math.min(VW * 0.56, h * 0.5), cx: VW / 2, cy: 56 + (h - 56 - 84) * 0.6,
			rx: VW * 0.37, up: h * 0.27, h,
		});
	} else {
		const w = VW - clamp(VW * 0.34, 400, 500);
		Object.assign(L, {
			home: Math.min(VW * 0.355, VH * 0.58), S: Math.min(w * 0.5, VH * 0.52), cx: w * 0.5, cy: VH * 0.52,
			rx: w * 0.375, up: VH * 0.365, h: VH,
		});
	}
	L.dpr = Math.max(1, window.devicePixelRatio || 1);
	document.documentElement.style.setProperty("--f", 1 / L.dpr); // CSS берёт отсюда масштаб декора на торте
	L.tape = tape.clientWidth;
	S.cakes.forEach(s => s.fit());
	S.variants.forEach(s => s.fit());
	refit();
	if (S.opened && S.opened.kind === "piece") pile();
	S.decoDirty = true;
	wake();
}
