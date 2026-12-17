/* Первый экран: название и цена по центру, счётчик, сетка, переход к позиции */
import { $, tape } from "../core/dom.js";
import { mod, calm, esc } from "../core/util.js";
import { S } from "../core/state.js";
import { pos } from "../engine/spring.js";
import { wake } from "../engine/loop.js";
import { openItem } from "../detail/card.js";

/* названия всех позиций раздела лежат готовыми, при смене только переключаем видимость */
let names = [], tall = [];

export function buildNames() {
	$("names").innerHTML = S.items
		.map(it => {
			// предлог не отрываем от слова
			const words = it.name.replace(/(^| )(\S) /g, "$1$2\u00a0").split(" ");
			const fit = Math.min(1, 8.4 / Math.max(...words.map(w => w.length))).toFixed(3);
			return `<div class="nm"><div class="big" style="--fit:${fit}">${words.map(w => `<span><i>${esc(w)}</i></span>`).join(" ")}</div><p class="price">${it.price()}</p></div>`;
		})
		.join("");
	names = [...$("names").children];
	measure();
}

/* высота названия нужна, чтобы кнопка «Открыть» ехала вниз вместе с ним */
export function measure() {
	tall = S.phone ? [] : names.map(e => e.offsetHeight);
	if (S.cur >= 0) placeBtn();
}
/* после изменения размера окна */
export const refit = () => {
	if (names.length) measure();
};

function placeBtn() {
	const b = $("h-open");
	if (S.phone || !tall.length) b.style.removeProperty("--drop");
	else b.style.setProperty("--drop", `${tall[S.cur]}px`); // дальше CSS сам двигает кнопку
}

const put = (el, t) => {
	if (el.textContent !== t) el.textContent = t;
};

/* по центру теперь позиция n */
export function setCur(n) {
	const was = S.cur, { cakes, items, N } = S;
	S.cur = n;
	if (cakes[was]) cakes[was].el.classList.remove("on");
	if (cakes[n]) cakes[n].el.classList.add("on");
	if (names[was]) names[was].classList.remove("now");
	names[n].classList.add("now");
	if (!calm && Math.abs(pos.s) < 5) {
		names[n].querySelectorAll("i").forEach((e, k) =>
			e.animate([{ transform: "translateY(115%)" }, { transform: "none" }], { duration: 420, delay: k * 45, easing: "cubic-bezier(.2,.8,.2,1)", fill: "backwards" }),
		);
	}
	put($("h-open"), items[n].open);
	put($("h-count"), `${n + 1} из ${N}`);
	placeBtn();
	if (!S.phone) {
		const g = $("grid"), p = g.querySelector("[aria-current=true]");
		if (p) p.setAttribute("aria-current", false);
		if (g.children[n]) g.children[n].setAttribute("aria-current", true);
	}
}

/* для экранного диктора: один раз, когда рулетка остановилась */
export function announce() {
	put($("h-name"), S.items[S.cur].name);
	tape.setAttribute("aria-valuenow", S.cur + 1);
	tape.setAttribute("aria-valuetext", S.items[S.cur].name);
}

/* куда крутить, чтобы позиция i оказалась по центру кратчайшим путём */
export const near = i => pos.to + mod(i - pos.to + S.N / 2, S.N) - S.N / 2;
export const centre = () => mod(Math.round(pos.to), S.N);
export const go = to => {
	S.free = false;
	pos.to = Math.round(to);
	wake();
};

export function initHome() {
	$("grid").addEventListener("click", e => {
		const b = e.target.closest("button");
		if (b) go(near(+b.dataset.i));
	});
	$("h-open").addEventListener("click", () => openItem(centre()));
}
