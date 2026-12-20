/* Позиция заказа: что выбрано, сколько стоит, как это описать и что написать в WhatsApp */
import { money, kg } from "../core/util.js";
import { S } from "../core/state.js";
import { priceAt, oldCake, PROMO } from "../core/pricing.js";
import { MENU_URL, CAKE_OFF, SET_PROMO } from "../data/shop.js";
import { CAKES, SHAPES, ADDONS, TOPPERS, CANDLES } from "../data/cakes.js";
import { SETS, BOUQUETS, PIECES } from "../data/strawberry.js";
import { BENTO, COLORS, FILLINGS } from "../data/bento.js";

/* короткая запись текущего выбора в открытой карточке: её кладём в заказ */
export function snapshot() {
	const { opened, st } = S, K = opened.kind, it = opened.it;
	if (K === "cake") return { kind: K, slug: it.c.slug, shape: st.sel, own: st.own, weight: st.weight, add: [...st.add].sort(), top: st.top, can: st.can, other: st.other };
	if (opened.shelf) return { kind: K, id: it.s.id, qty: st.qty };
	if (K === "piece") return { kind: K, dark: st.dark, white: st.white };
	return { kind: K, size: st.size, color: st.sel, text: st.text.trim(), fill: st.fill, other: st.other };
}

/* из записи выбора получаем всё для показа: название, цену, описание и текст сообщения */
export function line(o) {
	if (o.kind === "set") {
		const s = SETS.find(x => x.id === o.id), p = s.price - SET_PROMO, q = o.qty || 1;
		return {
			img: s.id, name: `Сет «${s.name}»`, price: p * q, old: SET_PROMO ? s.price * q : 0, off: PROMO,
			short: q > 1 ? `${q} × ${money(p)}` : s.items,
			desc: (q > 1 ? `${q} ${q < 5 ? "сета" : "сетов"}, в каждом ` : "") + s.items,
			msg:
				`🍓 Сет «${s.name}», клубника в шоколаде\n🎁 Внутри: ${s.items}\n🔢 Количество: ${q}\n` +
				`💰 Цена: ${q > 1 ? `${q} × ` : ""}${money(p)}${SET_PROMO ? ` (акция −${money(SET_PROMO)}, обычная ${money(s.price)})` : ""}\n` +
				`📷 Фото: ${s.photo || `${MENU_URL}img/strawberry/${s.id}.jpg`}\n`,
		};
	}
	if (o.kind === "bouquet") {
		const s = BOUQUETS.find(x => x.id === o.id), q = o.qty || 1;
		return {
			img: s.id, name: s.name, price: s.price * q, old: 0,
			short: q > 1 ? `${q} × ${money(s.price)}` : "клубника в шоколаде",
			desc: (q > 1 ? `${q} ${q < 5 ? "букета" : "букетов"}, в каждом ` : "") + s.items,
			msg:
				`💐 ${s.name}, клубника в шоколаде\n🎁 Внутри: ${s.items}\n🔢 Количество: ${q}\n` +
				`💰 Цена: ${q > 1 ? `${q} × ` : ""}${money(s.price)}\n📷 Фото: ${s.photo}\n`,
		};
	}
	if (o.kind === "piece") {
		const n = o.dark + o.white, p = PIECES.reduce((a, x) => a + x.price * o[x.key], 0);
		const parts = PIECES.filter(x => o[x.key]).map(x => `${x.name.toLowerCase()} ${o[x.key]} шт`);
		return {
			img: "pieces", name: "Клубника поштучно", price: p, old: 0, short: `${n} шт`, desc: `${n} шт: ${parts.join(", ")}`,
			msg:
				`🍓 Клубника в шоколаде поштучно\n` +
				PIECES.filter(x => o[x.key]).map(x => `${x.key === "dark" ? "🍫" : "🤍"} ${x.name}: ${o[x.key]} шт × ${money(x.price)}\n`).join("") +
				`💰 Всего ${n} шт, ${money(p)}\n`,
		};
	}
	if (o.kind === "bento") {
		const b = BENTO[o.size], c = COLORS[o.color], fill = o.fill >= 0 ? FILLINGS[o.fill].toLowerCase() : "";
		return {
			img: `${b.key}-${c.key}`, name: b.name, price: b.price, old: 0, short: `${b.grams}, ${c.msg}`,
			desc: [b.grams, `цвет ${c.msg}`, o.text && `надпись «${o.text}»`, fill && `начинка ${fill}`, o.other && "свой рисунок"].filter(Boolean).join(", "),
			msg:
				`🍰 ${b.name}, ${b.grams}: ${money(b.price)}\n🎨 Цвет крема: ${c.msg}\n` +
				(o.text ? `✍️ Надпись: «${o.text}»\n` : "") +
				`🍯 Начинка: ${fill || "обсудим"}\n` +
				(o.other ? `✨ Свой рисунок: обсудим\n` : "") +
				`🎁 В комплекте: ${b.kit}\n`,
		};
	}
	const c = CAKES.find(x => x.slug === o.slug), cake = priceAt(c, o.weight), extra = o.add.reduce((a, k) => a + ADDONS[k].price, 0);
	const old = oldCake(cake), key = SHAPES[o.shape].key;
	const form = o.own ? "своя форма" : SHAPES[o.shape].name.toLowerCase();
	const photo = MENU_URL + (key === c.shape ? `img/${c.slug}.jpg` : `img/shapes/${c.slug}-${key}.jpg`);
	return {
		img: `${c.slug}-${key}`, name: c.name, price: cake + extra, old: old ? old + extra : 0, off: CAKE_OFF,
		short: `${kg(o.weight)}, ${form}${extra ? `, добавки ${money(extra)}` : ""}`,
		desc: [kg(o.weight), form, ...o.add.map(k => ADDONS[k].name.toLowerCase()), o.top !== null && `надпись «${TOPPERS[o.top].name}»`, o.can !== null && `свечи ${CANDLES[o.can].msg}`, o.other && "другой декор"].filter(Boolean).join(", "),
		msg:
			`🎂 Торт «${c.name}»\n🍰 Начинка: ${c.filling.toLowerCase()}\n⚖️ Вес: ${kg(o.weight)}, ${money(cake)}${old ? ` (со скидкой 20%, обычная ${money(old)})` : ""}\n` +
			`🔷 Форма: ${o.own ? "своя, опишу в чате" : SHAPES[o.shape].msg}\n` +
			(o.add.length ? `➕ Добавки: ${o.add.map(k => `${ADDONS[k].name.toLowerCase()} ${ADDONS[k].amount} (+${money(ADDONS[k].price)})`).join(", ")}\n` : "") +
			(o.top !== null ? `🎀 Надпись: «${TOPPERS[o.top].name}» (бесплатно)\n` : "") +
			(o.can !== null ? `🕯️ Свечи: ${CANDLES[o.can].msg} (бесплатно)\n` : "") +
			(o.other ? `✨ Другой декор: обсудим\n` : "") +
			(o.own ? "" : `📷 Фото: ${photo}\n`),
	};
}
