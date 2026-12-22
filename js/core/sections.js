/* Разделы рулетки и их позиции. У клубники две рулетки: боксы и букеты */
import { money, kg } from "./util.js";
import { priceAt, oldCake, priceHTML, PROMO } from "./pricing.js";
import { CAKE_OFF, SET_PROMO } from "../data/shop.js";
import { CAKES, SHAPES } from "../data/cakes.js";
import { SETS, BOUQUETS, PIECES, PIECE_TINT } from "../data/strawberry.js";
import { BENTO, COLORS, BENTO_SHOW } from "../data/bento.js";

export const shapeIdx = k => SHAPES.findIndex(s => s.key === k);
export const colorIdx = k => COLORS.findIndex(s => s.key === k);

export const SECTIONS = {
	cakes: CAKES.map(c => ({
		kind: "cake", id: c.slug, c, name: c.name, file: `${c.slug}-${c.shape}`, tint: c.tint, open: "Открыть торт",
		price: () => {
			const p = priceAt(c, c.weight);
			return priceHTML(money(p), oldCake(p), `за ${kg(c.weight)}`, CAKE_OFF);
		},
	})),
	strawberry: [
		...SETS.map(s => ({
			kind: "set", id: s.id, s, name: s.name, file: s.id, tint: s.tint, open: "Открыть сет",
			price: () => priceHTML(money(s.price - SET_PROMO), SET_PROMO && s.price, `за ${s.count}`, PROMO),
		})),
		{
			kind: "piece", id: "pieces", name: "Клубника поштучно", file: "pieces", tint: PIECE_TINT, open: "Набрать ягоды",
			price: () => priceHTML(`от ${money(Math.min(...PIECES.map(p => p.price)))}`, 0, "за штуку"),
		},
	],
	bouquets: BOUQUETS.map(s => ({
		kind: "bouquet", id: s.id, s, name: s.name, file: s.id, tint: s.tint, open: "Открыть букет",
		price: () => priceHTML(money(s.price), 0, `за ${s.count}`),
	})),
	bento: BENTO_SHOW.map(([size, color, tint]) => ({
		kind: "bento", id: `${BENTO[size].key}-${color}`, size, color, name: BENTO[size].name, file: `${BENTO[size].key}-${color}`, tint, open: "Оформить бенто",
		price: () => priceHTML(money(BENTO[size].price), 0, `за ${BENTO[size].grams}`),
	})),
};

/* с какой позиции начинается каждый раздел */
export const START = { cakes: 1, strawberry: 2, bouquets: 1, bento: 0 };

/* рулетки внутри раздела «Клубника»: переключатель над лентой */
export const KINDS = [["strawberry", "Боксы"], ["bouquets", "Букеты"]];
/* какая вкладка в шапке подсвечена */
export const tabOf = sec => (sec === "bouquets" ? "strawberry" : sec);

/* картинки-варианты одной позиции: формы торта, цвета бенто */
export const filesOf = it =>
	it.kind === "cake" ? SHAPES.map(s => `${it.c.slug}-${s.key}`)
	: it.kind === "bento" ? COLORS.map(s => `${BENTO[it.size].key}-${s.key}`)
	: [];

/* найти позицию по адресу после # */
export const find = id => {
	for (const k in SECTIONS) {
		const i = SECTIONS[k].findIndex(x => x.id === id);
		if (i >= 0) return [k, i];
	}
	return null;
};
