/* Кнопки и переключатели в панели открытой карточки */
import { $ } from "../core/dom.js";
import { clamp, money } from "../core/util.js";
import { S } from "../core/state.js";
import { ADDONS, TOPPERS, CANDLES } from "../data/cakes.js";
import { PIECES, PIECE_MAX } from "../data/strawberry.js";
import { CAKE_OFF } from "../data/shop.js";
import { turnTo, nearRing } from "./card.js";
import { sync } from "./panel.js";

const btns = (list, f) => list.map(f).join("");

/* переключатель с бегунком: вес, размер, начинка */
export function seg(id, labels, pick) {
	const box = $(id);
	box.innerHTML = "<i></i>" + labels.map((l, i) => `<button type="button" role="radio" data-i="${i}">${l}</button>`).join("");
	if (!box.ready) {
		box.ready = true;
		box.addEventListener("click", e => {
			const b = e.target.closest("button");
			if (b) box.pick(+b.dataset.i);
		});
		box.addEventListener("keydown", e => {
			const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
			if (!d) return;
			e.preventDefault();
			const b = [...box.querySelectorAll("button")], i = clamp(b.indexOf(document.activeElement) + d, 0, b.length - 1);
			b[i].focus();
			box.pick(i);
		});
	}
	box.pick = pick;
}

/* отметить выбранную кнопку; бегунок двигает CSS по переменным --n (сколько кнопок) и --i (какая выбрана) */
export function segSet(id, i) {
	const box = $(id), b = [...box.querySelectorAll("button")];
	b.forEach((e, n) => {
		e.setAttribute("aria-checked", n === i);
		e.tabIndex = n === i || (i < 0 && !n) ? 0 : -1;
	});
	box.style.setProperty("--n", b.length);
	box.style.setProperty("--i", Math.max(i, 0));
	box.classList.toggle("nopick", i < 0);
}

const pic = (d, i) => `<button type="button" data-i="${i}" aria-pressed="false"><img src="img/decor/${d.photo}.jpg" alt="" loading="lazy" decoding="async">${d.name}</button>`;

export function initControls() {
	/* то, что не зависит от выбранной позиции, рисуем один раз */
	$("addons").innerHTML = btns(ADDONS, (a, i) => `<button type="button" data-i="${i}" aria-pressed="false"><img src="img/bits/${a.key}.webp" alt=""><b>${a.name}</b><span>${a.amount}</span><span>+${money(a.price)}</span></button>`);
	$("toppers").innerHTML = btns(TOPPERS, pic);
	$("candles").innerHTML = btns(CANDLES, pic);
	$("w-off").textContent = CAKE_OFF && `скидка ${CAKE_OFF}`;
	$("w-off").hidden = !CAKE_OFF;
	$("rows").innerHTML = btns(PIECES, p => `<div class="row"><img src="img/bits/${p.key}.webp" alt=""><div><b>${p.name}</b><span>${money(p.price)} за штуку</span></div>
	<div class="step" role="group" aria-label="${p.name}, количество"><button type="button" data-k="${p.key}" data-d="-1" aria-label="Меньше">−</button><output>0</output><button type="button" data-k="${p.key}" data-d="1" aria-label="Больше">+</button></div></div>`);

	$("shapes").addEventListener("click", e => {
		const b = e.target.closest("button");
		if (!b) return;
		if (b.id === "own") {
			S.st.own = !S.st.own;
			return sync();
		}
		turnTo(nearRing(+b.dataset.i));
	});
	$("addons").addEventListener("click", e => {
		const b = e.target.closest("button");
		if (!b) return;
		const i = +b.dataset.i, add = S.st.add;
		add.has(i) ? add.delete(i) : add.add(i);
		sync();
	});
	const one = (id, key) =>
		$(id).addEventListener("click", e => {
			const b = e.target.closest("button");
			if (b) {
				const i = +b.dataset.i;
				S.st[key] = S.st[key] === i ? null : i;
				sync();
			}
		});
	one("toppers", "top");
	one("candles", "can");
	$("other").addEventListener("click", () => {
		S.st.other = !S.st.other;
		sync();
	});
	$("words").addEventListener("input", e => {
		S.st.text = e.target.value;
		sync();
	});
	$("rows").addEventListener("click", e => {
		const b = e.target.closest("[data-k]");
		if (!b) return;
		const k = b.dataset.k, d = +b.dataset.d, st = S.st;
		if (d > 0 && st.dark + st.white >= PIECE_MAX) return;
		st[k] = Math.max(0, st[k] + d);
		sync();
	});
	$("qty").addEventListener("click", e => {
		const b = e.target.closest("button");
		if (b) {
			S.st.qty = clamp(S.st.qty + +b.dataset.d, 1, 20);
			sync();
		}
	});
}
