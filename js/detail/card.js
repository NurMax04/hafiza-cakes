/* Открытая карточка: что внутри, как открывается, закрывается и переключает варианты */
import { $, $$ } from "../core/dom.js";
import { mod, kg, money } from "../core/util.js";
import { S } from "../core/state.js";
import { thumb } from "../core/assets.js";
import { weightsOf } from "../core/pricing.js";
import { shapeIdx, colorIdx, filesOf, find } from "../core/sections.js";
import { SHAPES } from "../data/cakes.js";
import { SETS, SET_TEXT, BOUQUETS, BOUQUET_TEXT, PIECE_TEXT } from "../data/strawberry.js";
import { BENTO, COLORS, FILLINGS } from "../data/bento.js";
import { pos, open, ring, size, inside } from "../engine/spring.js";
import { Sprite } from "../engine/sprite.js";
import { wake } from "../engine/loop.js";
import { settleTint } from "../engine/background.js";
import { showSection } from "../home/tabs.js";
import { seg } from "./controls.js";
import { panel, sync } from "./panel.js";
import { shift, resetScroll } from "./scroll.js";
import { renderDeco, redrawIcing, strip } from "../decor/decor.js";
import { near } from "../home/names.js";

const bentoScale = s => (s ? 1.02 : 0.92);
const weightScale = w => 0.8 + 0.052 * w;

/* что выбрано в карточке, пока человек ничего не трогал */
function state(i) {
	const it = S.items[i], K = it.kind, c = it.c;
	S.opened = {
		i, it, kind: K,
		M: { cake: 4, set: SETS.length, bouquet: BOUQUETS.length, bento: COLORS.length, piece: 0 }[K],
		shelf: K === "set" || K === "bouquet", // варианты, это соседи по рулетке: боксы или букеты
		home: K === "cake" ? shapeIdx(c.shape) : K === "bento" ? colorIdx(it.color) : K === "set" || K === "bouquet" ? i : 0,
	};
	const st = (S.st = { sel: S.opened.home, other: false, own: false });
	if (K === "cake") Object.assign(st, { weight: c.weight, add: new Set(), top: null, can: null });
	if (S.opened.shelf) st.qty = 1;
	if (K === "bento") Object.assign(st, { size: it.size, text: "", fill: -1 });
	if (K === "piece") Object.assign(st, { dark: 5, white: 5 });
}

/* разметка карточки под этот товар */
let dressed = "";
function dress() {
	const { it, kind: K } = S.opened, c = it.c;
	// кнопки живут дольше, чем один выбор: состояние берём из S.st в момент нажатия
	if (K === "cake") {
		const ws = weightsOf(c);
		seg("weights", ws.map(w => `${String(w).replace(".", ",")} кг`), n => {
			S.st.weight = ws[n];
			size.to = weightScale(S.st.weight);
			size.s += 0.4;
			sync();
			wake();
		});
	}
	if (K === "bento") {
		$("words").value = "";
		seg("sizes", BENTO.map(b => `${b.grams}<small>${money(b.price)}</small>`), n => {
			if (n === S.st.size) return;
			S.st.size = n;
			size.to = bentoScale(n);
			size.s += n ? 1 : -1;
			[...S.variants, S.cakes[S.opened.i]].forEach(v => v.set(`${BENTO[n].key}-${COLORS[v.idx ?? S.opened.home].key}`));
			info();
			sync();
			wake();
		});
		seg("fills", FILLINGS, n => {
			S.st.fill = S.st.fill === n ? -1 : n;
			sync();
		});
	}
	const files = filesOf(it);
	chips(files.length ? files : null);
	info();
	$$("[data-for]").forEach(e => (e.hidden = !e.dataset.for.split(" ").includes(K)));
	$("other").hidden = K !== "cake" && K !== "bento";
	$("other").textContent = K === "bento" ? "Нужен свой рисунок, обсудим в чате" : "Нужен другой декор, обсудим в чате";
	$("sum").val = 0;
	panel();
	dressed = it.id;
}

/* панель собираем в простое, пока человек смотрит на рулетку: при нажатии останется только показать */
export function rehearse(i) {
	if (S.opened || dressed === S.items[i].id) return;
	state(i);
	dress();
	S.opened = S.st = null;
}

export function openItem(i, push = true) {
	if (inside()) return;
	if (S.opened) finishClose();
	S.free = false;
	pos.to = near(i);
	state(i);
	const { it, kind: K } = S.opened;
	if (dressed !== it.id) dress();
	dressed = "";
	size.jump(K === "cake" ? weightScale(it.c.weight) : K === "set" || K === "bouquet" ? 0.94 : K === "bento" ? bentoScale(it.size) : 1);
	ring.jump(S.opened.home);
	if (K === "bento") {
		document.fonts.load("40px Pacifico", "Аяқ").then(() => {
			if (S.opened && S.opened.kind === "bento" && S.st.text) redrawIcing();
		});
	}
	filesOf(it).forEach((f, idx) => {
		if (idx !== S.opened.home) {
			const v = new Sprite(f);
			v.idx = idx;
			S.variants.push(v);
		}
	});
	resetScroll();
	document.body.classList.add("is-open");
	settleTint();
	shift(0);
	open.to = 1;
	renderDeco();
	wake();
	setTimeout(() => {
		if (inside() && !document.activeElement.closest(".detail")) $(S.phone ? "close-top" : "close").focus({ preventScroll: true });
	}, 1000);
	if (push) history.pushState({ item: it.id }, "", "#" + it.id);
}

/* маленькие кнопки под кругом */
function chips(files) {
	const K = S.opened.kind, list = K === "cake" ? SHAPES : K === "bento" ? COLORS : K === "set" ? SETS : K === "bouquet" ? BOUQUETS : [];
	$("shapes").innerHTML =
		list.map((s, i) => `<button type="button" data-i="${i}"><img src="${thumb(files ? files[i] : s.id)}" alt="" decoding="async">${s.name}${s.count ? `<small>${s.count}</small>` : ""}</button>`).join("") + // у боксов и букетов под названием сколько клубники
		(K === "cake"
			? `<button type="button" id="own"><svg viewBox="0 0 40 40" aria-hidden="true"><path d="M8 24c-3-8 5-16 12-13 5 2 8-2 11 2 4 6 1 16-7 18-7 2-13 0-16-7z" stroke-dasharray="4 4"/></svg>Своя форма</button>`
			: "");
}

/* название, текст и факты */
function info() {
	const { opened, st } = S, it = opened.it, K = opened.kind;
	const fact = rows => ($("d-facts").innerHTML = rows.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join(""));
	$("d-price").hidden = !opened.shelf;
	const title = K === "bento" ? BENTO[st.size].name : it.name;
	$("d-name").textContent = title;
	$("d-name").style.setProperty("--fit", Math.min(1, 9.4 / Math.max(...title.split(" ").map(w => w.length))).toFixed(3));
	if (K === "cake") {
		$("d-text").textContent = it.c.text;
		fact([["Начинка", it.c.filling], ["На фото", `${kg(it.c.weight)}, ${SHAPES[opened.home].name.toLowerCase()}`]]);
	}
	if (K === "set") {
		$("d-price").innerHTML = it.price();
		$("d-text").textContent = SET_TEXT;
		fact([["Внутри", it.s.items], ["Шоколад", "бельгийский, 100%"], ["Входит в цену", "упаковка и пакет"]]);
	}
	if (K === "bouquet") {
		$("d-price").innerHTML = it.price();
		$("d-text").textContent = BOUQUET_TEXT;
		fact([["Внутри", it.s.items], ["Шоколад", "белый, молочный и тёмный"]]);
	}
	if (K === "piece") {
		$("d-text").textContent = PIECE_TEXT;
		fact([["Шоколад", "бельгийский, 100%"]]);
	}
	if (K === "bento") {
		const b = BENTO[st.size];
		$("d-text").textContent = b.text;
		fact([["Вес", b.grams], ["В комплекте", b.kit]]);
		$$("#shapes [data-i] img").forEach((g, i) => (g.src = thumb(`${b.key}-${COLORS[i].key}`)));
	}
}

export function closeItem(pop) {
	if (!inside()) return;
	if (!pop && history.state && history.state.item) return history.back();
	const { opened } = S;
	document.body.classList.remove("is-open");
	if (!opened.shelf && opened.M) ring.to = nearRing(opened.home);
	size.to = 1;
	if (opened.kind === "bento") S.cakes[opened.i].set(opened.it.file);
	strip();
	shift(0, true);
	open.to = 0;
	wake();
	setTimeout(() => {
		if (!inside() && document.activeElement === document.body) $("h-open").focus({ preventScroll: true });
	}, 1000);
}

export function finishClose() {
	strip();
	S.variants.forEach(v => v.el.remove());
	S.variants = [];
	if (S.opened && S.opened.kind === "bento") S.cakes[S.opened.i].set(S.opened.it.file);
	S.opened = null;
	S.st = null;
}

/* ближайшее положение поворотного круга, на котором спереди вариант i */
export const nearRing = i => ring.to + mod(i - ring.to + S.opened.M / 2, S.opened.M) - S.opened.M / 2;

/* повернуть круг: вперёд выходит вариант с номером to */
export function turnTo(to) {
	const { opened, st } = S;
	ring.to = to;
	st.sel = mod(to, opened.M);
	st.own = false;
	if (opened.shelf) {
		opened.i = st.sel;
		opened.it = S.items[st.sel];
		pos.to = near(st.sel);
		settleTint();
		info();
		history.replaceState({ item: opened.it.id }, "", "#" + opened.it.id);
	}
	sync();
	wake();
}

export function initCard() {
	$("close").addEventListener("click", () => closeItem());
	$("close-top").addEventListener("click", () => closeItem());
	$("brand").addEventListener("click", e => {
		e.preventDefault();
		if (inside()) return closeItem();
		if (S.sec !== "cakes") {
			showSection("cakes");
			history.replaceState({ sec: S.sec }, "", location.pathname);
		}
	});
	addEventListener("popstate", e => {
		const s = e.state || {};
		if (!s.item) {
			if (inside()) closeItem(true);
			if (s.sec && s.sec !== S.sec) showSection(s.sec);
			return;
		}
		const f = find(s.item);
		if (f && !inside()) {
			if (f[0] !== S.sec) showSection(f[0], f[1], true);
			openItem(f[1], false);
		}
	});
}
