/* Заказ: корзина в браузере, кнопка «Добавить», окно со списком и отправка в WhatsApp */
import { $ } from "../core/dom.js";
import { mix, money, calm, esc } from "../core/util.js";
import { S, L } from "../core/state.js";
import { thumb } from "../core/assets.js";
import { WHATSAPP } from "../data/shop.js";
import { snapshot, line } from "./line.js";

function load() {
	try {
		return (JSON.parse(localStorage.getItem("hafiza-order")) || []).map(o => ({ kind: "cake", ...o }));
	} catch {
		return [];
	}
}
function save() {
	try {
		localStorage.setItem("hafiza-order", JSON.stringify(order));
	} catch {}
	$("order-count").textContent = order.length;
}

const order = load();
export const addBtn = $("add");
let addT = 0;

export function resetAdd() {
	clearTimeout(addT);
	addBtn.className = "btn add";
	addBtn.firstChild.textContent = "Добавить в заказ";
}

/* копия торта улетает в «Заказ» */
function fly() {
	if (calm) return;
	const { opened, st, cakes, variants } = S, K = opened.kind;
	const v = opened.shelf ? cakes[st.sel] : K === "piece" ? null : st.sel === opened.home ? cakes[opened.i] : variants.find(v => v.idx === st.sel);
	const r = v ? v.img.getBoundingClientRect() : { left: L.cx - L.S * 0.4, top: L.cy - L.S * 0.4, width: L.S * 0.8, height: L.S * 0.7 };
	const b = $("order-count").getBoundingClientRect(), g = new Image();
	g.src = v ? v.img.src : "img/cakes/pieces.webp";
	g.className = "ghost";
	g.style.width = r.width + "px";
	document.body.append(g);
	const x1 = b.left + b.width / 2 - r.width / 2, y1 = b.top + b.height / 2 - r.height / 2;
	g.animate(
		[
			{ transform: `translate(${r.left}px,${r.top}px) scale(1)`, opacity: 0.95 },
			{ transform: `translate(${mix(r.left, x1, 0.45)}px,${mix(r.top, y1, 0.95)}px) scale(.42)`, opacity: 0.95, offset: 0.6 },
			{ transform: `translate(${x1}px,${y1}px) scale(.04)`, opacity: 0.6 },
		],
		{ duration: 760, easing: "cubic-bezier(.5,0,.3,1)" },
	).onfinish = () => g.remove();
}

function showOrder() {
	renderOrder();
	if (!$("order").open) $("order").showModal();
}

function renderOrder() {
	const ls = order.map(line), sum = ls.reduce((a, l) => a + l.price, 0), old = ls.reduce((a, l) => a + (l.old || l.price), 0);
	$("o-list").innerHTML = ls
		.map((l, i) => `<li><img src="${thumb(l.img)}" alt=""><b>${esc(l.name)}</b><span class="price"><b>${money(l.price)}</b>${l.old ? `<s>${money(l.old)}</s>` : ""}</span><p>${esc(l.desc)}${l.old ? ` <em class="off">${l.off}</em>` : ""}</p><button class="del" type="button" data-i="${i}">Убрать</button></li>`)
		.join("");
	$("o-empty").hidden = order.length > 0;
	$("o-foot").hidden = !order.length;
	$("o-sum").textContent = money(sum);
	$("o-old").textContent = old > sum ? money(old) : "";
	const body = ls.map((l, i) => (ls.length > 1 ? `${i + 1}. ` : "") + l.msg).join("\n");
	$("o-send").href =
		"https://api.whatsapp.com/send?phone=" + WHATSAPP + "&text=" +
		encodeURIComponent(`Здравствуйте! Хочу сделать заказ.\n\n${body}\n💰 Итого: ≈ ${money(sum)}${old > sum ? ` (без скидок было бы ${money(old)})` : ""}`);
}

export function initCart() {
	save();
	addBtn.addEventListener("click", () => {
		if (addBtn.classList.contains("load")) return;
		if (addBtn.classList.contains("done")) return showOrder();
		addBtn.classList.add("load");
		const item = snapshot();
		addT = setTimeout(() => {
			order.push(item);
			fly();
			addBtn.classList.remove("load");
			addBtn.classList.add("done");
			addBtn.firstChild.textContent = "Открыть заказ";
			setTimeout(() => {
				save();
				const b = $("order-open");
				b.classList.remove("bump");
				void b.offsetWidth;
				b.classList.add("bump");
			}, calm ? 0 : 620);
		}, calm ? 0 : 420);
	});
	$("order-open").addEventListener("click", showOrder);
	$("order-close").addEventListener("click", () => $("order").close());
	$("order").addEventListener("click", e => {
		if (e.target === $("order")) $("order").close();
		const b = e.target.closest(".del");
		if (b) {
			order.splice(+b.dataset.i, 1);
			save();
			renderOrder();
		}
	});
}
