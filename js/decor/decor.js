/* Декор открытой карточки: добавки, карточка с надписью, свечи, надпись кремом */
import { $$ } from "../core/dom.js";
import { clamp, mix, calm, esc } from "../core/util.js";
import { S, L } from "../core/state.js";
import { PAD } from "../data/images.js";
import { ADDONS, TOPPERS, CANDLES } from "../data/cakes.js";
import { BITS, KIT, CANDLE_AT, CANDLE_SPOT, ICING } from "../data/decor.js";
import { size } from "../engine/spring.js";
import { wake } from "../engine/loop.js";
import { box, drop } from "./layer.js";
import { pile, clearBerries } from "./berries.js";

const live = { bits: new Map(), card: null, can: null, text: "" };
const all = () => [...S.variants, S.cakes[S.opened.i]];
const front = v => (v.idx ?? S.opened.home) === S.st.sel; // огоньки шевелятся только у переднего торта

/* убрать весь декор */
export function strip() {
	live.bits.forEach(a => a.forEach(drop));
	live.bits.clear();
	if (live.card) drop(live.card);
	live.card = null;
	live.can = null;
	live.text = "";
	clearBerries();
	$$(".candle,.icing").forEach(e => e.remove());
}

/* привести декор в соответствие с выбором в карточке */
export function renderDeco() {
	const { opened, st } = S, K = opened.kind;
	const want = K === "cake" ? [...st.add].map(k => ADDONS[k].key) : K === "bento" ? KIT[st.size] : [];
	want.forEach(key => {
		if (live.bits.has(key)) return;
		live.bits.set(key, BITS[key].map(([x, y, w, r], i) => {
			const e = document.createElement("div");
			e.className = "bit";
			e.at = [x, y, w];
			const g = new Image();
			g.src = `img/bits/${key}.webp`;
			g.onload = () => { S.decoDirty = true; wake(); };
			g.style.transform = `rotate(${r}deg)`;
			e.append(g);
			box.append(e);
			fall(g, r, i * 60 + (K === "bento" ? 240 : 0));
			return e;
		}));
	});
	live.bits.forEach((a, key) => {
		if (!want.includes(key)) {
			live.bits.delete(key);
			a.forEach(drop);
		}
	});
	const t = K === "cake" ? st.top : null;
	if ((live.card ? live.card.k : null) !== t) {
		if (live.card) {
			drop(live.card);
			live.card = null;
		}
		if (t !== null) {
			const e = document.createElement("div");
			e.className = "card";
			e.k = t;
			e.innerHTML = `<img src="img/decor/${TOPPERS[t].photo}.jpg" alt="">`;
			box.append(e);
			live.card = e;
			if (!calm) e.animate([{ opacity: 0, marginTop: "40px" }, { opacity: 1, marginTop: 0 }], { duration: 380, easing: "cubic-bezier(.2,.8,.2,1)" });
		}
	}
	if (K === "cake" && live.can !== st.can) {
		live.can = st.can;
		$$(".candle").forEach(e => e.remove());
		if (st.can !== null) all().forEach(candles);
	}
	if (K === "bento") {
		const key = st.size + "|" + st.text.trim();
		if (live.text !== key) {
			live.text = key;
			$$(".icing").forEach(e => e.remove());
			if (st.text.trim()) all().forEach(icing);
		}
	}
	if (K === "piece") pile();
	if (!opened.shelf) all().forEach(v => v.el.classList.toggle("front", front(v)));
	S.decoDirty = true;
	wake();
}

/* шрифт для надписи подгрузился: рисуем надпись заново */
export function redrawIcing() {
	live.text = "";
	renderDeco();
}

/* добавка падает на торт и подпрыгивает */
function fall(g, r, delay) {
	if (calm) return;
	g.animate(
		[
			{ transform: `translateY(-${S.VH * 0.6}px) rotate(${r - 200}deg)`, easing: "cubic-bezier(.5,0,.9,.6)" },
			{ transform: `translateY(0) rotate(${r - 20}deg)`, offset: 0.55, easing: "cubic-bezier(.1,.6,.4,1)" },
			{ transform: `translateY(-26px) rotate(${r - 8}deg)`, offset: 0.74, easing: "cubic-bezier(.6,0,.9,.6)" },
			{ transform: `translateY(0) rotate(${r}deg)` },
		],
		{ duration: 720, delay, fill: "backwards" },
	);
}

/* пять свечей на торте v */
function candles(v) {
	const c = S.opened.it.c, key = v.file.slice(c.slug.length + 1);
	const at = (CANDLE_SPOT[c.slug] || {})[key] || CANDLE_AT[key], set = CANDLES[S.st.can].set, n = 5, H = 0.3 / v.n, W = H * 0.062;
	for (let i = 0; i < n; i++) {
		const t = i / (n - 1) - 0.5, e = document.createElement("div");
		e.className = "candle";
		const x = PAD.L + v.w * (at[0] + t * at[2]), y = PAD.T + v.h * (at[1] + (at[3] || 0) * t - 0.05 * (1 - 4 * t * t));
		e.style.cssText = `left:${x - W / 2}px;top:${y - H}px;width:${W}px;height:${H}px;transform:rotate(${t * 7}deg)`;
		e.innerHTML = `<img src="img/bits/${set[i % set.length]}.webp" alt="">`;
		v.over().append(e);
		if (!calm && front(v)) e.animate([{ opacity: 0, translate: `0 ${-H * 0.7}px` }, { opacity: 1, translate: "0 0" }], { duration: 420, delay: i * 50, easing: "cubic-bezier(.3,1.3,.5,1)", fill: "backwards" });
	}
}

/* надпись кремом: подбираем переносы так, чтобы буквы были как можно крупнее */
const pen = document.createElement("canvas").getContext("2d");
function icing(v) {
	const st = S.st, A = ICING[st.size], words = st.text.trim().split(/\s+/);
	pen.font = "100px Pacifico";
	let best = { s: 0 };
	for (let n = 1; n <= Math.min(3, words.length); n++) {
		const cuts = n === 1 ? [[]]
			: n === 2 ? words.slice(1).map((_, i) => [i + 1])
			: words.flatMap((_, i) => words.map((_, j) => [i + 1, j + 1])).filter(([a, b]) => a < b && b < words.length);
		for (const c of cuts) {
			const ls = [0, ...c].map((a, i) => words.slice(a, c[i] ?? words.length).join(" "));
			const w = Math.max(...ls.map(l => pen.measureText(l).width)), s = Math.min((A.w / w) * 100, A.h / (n * 1.2));
			if (s > best.s) best = { s, ls };
		}
	}
	const e = document.createElement("div");
	e.className = "icing";
	e.style.cssText = `left:${PAD.L + A.x}px;top:${PAD.T + A.y}px;font-size:${Math.min(best.s, st.size ? 92 : 40).toFixed(1)}px;transform:translate(-50%,-50%) scaleY(.8) rotate(${A.r}deg)`;
	e.innerHTML = best.ls.map(esc).join("<br>");
	v.over().append(e);
}

/* вызывается каждый кадр: прозрачность слоя и положение добавок */
let boxO = -1, decoG = 0;
export function deco(o) {
	const a = Math.round(clamp(o * 2 - 1, 0, 1) * 50) / 50;
	if (a !== boxO) box.style.opacity = boxO = a;
	const g = size.v;
	if (!S.decoDirty && Math.abs(g - decoG) < 0.0005) return;
	S.decoDirty = false;
	decoG = g;
	if (!live.bits.size && !live.card) return;
	const sc = L.S * 1.06, X = L.cx, Y = L.cy;
	live.bits.forEach(b => b.forEach(e => {
		const [x, y, w] = e.at, i = e.firstChild, ar = i.naturalWidth ? i.naturalHeight / i.naturalWidth : 1, W = w * sc;
		if (e.W !== W) {
			e.W = W;
			e.style.width = W + "px";
			e.style.zIndex = Math.round(y * 100);
		}
		e.style.transform = `translate(${(X + x * sc * mix(0.9, 1, g) - W / 2).toFixed(1)}px,${(Y + y * sc * mix(0.78, 1, g) - (W * Math.max(ar, 1)) / 2).toFixed(1)}px)`;
	}));
	if (live.card) {
		live.card.style.transform = S.phone
			? `translate(${S.VW - 108}px,${Y - L.up * 0.98}px) rotate(5deg)`
			: `translate(${X + sc * 0.56}px,${Y - L.up * 1.02}px) rotate(5deg)`;
	}
}
