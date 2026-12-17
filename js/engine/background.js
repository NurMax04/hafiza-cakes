/* Фон: цвет плавно переходит от одной позиции к другой */
import { $$ } from "../core/dom.js";
import { mix, mod, calm } from "../core/util.js";
import { S } from "../core/state.js";
import { pos } from "./spring.js";

const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const css = c => `rgb(${c.map(Math.round).join(",")})`;
const metaTint = document.querySelector("meta[name=theme-color]");
const [bgA, bgB, bgC] = $$("#bg i");
let TINT = [], bgI = null, bgO = -1, tintKey = "";

/* цвета позиций нового раздела */
export const setTints = items => { TINT = items.map(i => rgb(i.tint)); };
export const tintAt = i => TINT[mod(i, S.N)];
export const resetBg = () => { bgI = null; };

export function tintNow() {
	const a = Math.floor(pos.v), t = pos.v - a, e = t * t * (3 - 2 * t);
	return TINT[mod(a, S.N)].map((v, i) => mix(v, TINT[mod(a + 1, S.N)][i], e));
}

/* два слоя: нижний с цветом текущей позиции, верхний с цветом следующей, меняется только прозрачность верхнего */
export function paint() {
	const a = Math.floor(pos.v), t = pos.v - a, e = Math.round(t * t * (3 - 2 * t) * 200) / 200;
	if (a !== bgI) {
		bgI = a;
		bgA.style.backgroundColor = css(TINT[mod(a, S.N)]);
		bgB.style.backgroundColor = css(TINT[mod(a + 1, S.N)]);
	}
	if (e !== bgO) bgB.style.opacity = bgO = e;
}

/* при смене раздела старый цвет тает поверх нового */
export function crossfade(from) {
	if (calm || bgI === null) return;
	bgC.style.backgroundColor = css(from);
	bgC.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 450, easing: "ease-out" });
}

/* цвет панели и адресной строки меняем один раз, а не каждый кадр */
export function settleTint(c = tintAt(Math.round(pos.to))) {
	const s = css(c);
	if (s === tintKey) return;
	tintKey = s;
	document.documentElement.style.setProperty("--tint", s);
	metaTint.content = s;
}
