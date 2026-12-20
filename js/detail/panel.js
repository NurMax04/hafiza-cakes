/* Панель карточки: какие кнопки нажаты, сумма внизу */
import { $, $$ } from "../core/dom.js";
import { mix, money, calm } from "../core/util.js";
import { S } from "../core/state.js";
import { weightsOf } from "../core/pricing.js";
import { PIECES, PIECE_MAX } from "../data/strawberry.js";
import { segSet } from "./controls.js";
import { snapshot, line } from "../order/line.js";
import { addBtn, resetAdd } from "../order/cart.js";
import { renderDeco } from "../decor/decor.js";

/* после любого выбора: обновить панель и то, что лежит на торте */
export function sync() {
	panel();
	renderDeco();
}

export function panel() {
	const { opened, st } = S, K = opened.kind;
	const chip = $$("#shapes [data-i]");
	const press = (id, f) => $(id).querySelectorAll("button").forEach((b, i) => b.setAttribute("aria-pressed", f(i)));
	chip.forEach((b, i) => b.setAttribute("aria-pressed", i === st.sel && !st.own));
	if ($("own")) $("own").setAttribute("aria-pressed", st.own);
	$("other").setAttribute("aria-pressed", st.other);
	if (K === "cake") {
		segSet("weights", weightsOf(opened.it.c).indexOf(st.weight));
		press("addons", i => st.add.has(i));
		press("toppers", i => i === st.top);
		press("candles", i => i === st.can);
	}
	if (K === "bento") {
		segSet("sizes", st.size);
		segSet("fills", st.fill);
	}
	if (opened.shelf) {
		const b = $("qty").querySelectorAll("button");
		$("qty").querySelector("output").textContent = st.qty;
		b[0].disabled = st.qty < 2;
		b[1].disabled = st.qty > 19;
	}
	if (K === "piece") {
		const n = st.dark + st.white;
		$$("#rows .row").forEach((r, i) => {
			const k = PIECES[i].key, b = r.querySelectorAll("button");
			r.querySelector("output").textContent = st[k];
			b[0].disabled = !st[k];
			b[1].disabled = n >= PIECE_MAX;
		});
	}
	const l = line(snapshot());
	count($("sum"), l.price);
	$("sum-old").textContent = l.old ? money(l.old) : "";
	$("sum-note").textContent = l.price ? l.short : "Нажмите плюс у белого или тёмного";
	addBtn.disabled = !l.price;
	resetAdd();
}

/* цифры докручиваются до новой суммы */
function count(el, to) {
	const from = el.val || to, t0 = performance.now();
	el.val = to;
	cancelAnimationFrame(el.raf);
	if (calm || from === to) {
		el.textContent = money(to);
		return;
	}
	const f = now => {
		const t = Math.min(1, (now - t0) / 420), e = 1 - Math.pow(1 - t, 3);
		el.textContent = money(Math.round(mix(from, to, e) / 10) * 10);
		if (t < 1) el.raf = requestAnimationFrame(f);
		else el.textContent = money(to);
	};
	el.raf = requestAnimationFrame(f);
}
