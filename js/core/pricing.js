/* Цены и скидки */
import { mix, money } from "./util.js";
import { CAKE_OFF, CAKE_OLD, SET_PROMO } from "../data/shop.js";

/* цена за целый вес из прайса; 1,5 кг считается как середина между 1 и 2 */
export const priceAt = (c, w) => {
	const a = Math.floor(w), b = Math.ceil(w), p = c.prices;
	return Math.round(mix(p[a - 1], p[b - 1], w - a) / 10) * 10;
};
export const oldCake = p => (CAKE_OFF ? Math.round((p * CAKE_OLD) / 10) * 10 : 0);
export const weightsOf = c => [...new Set([1, 2, 3, 4, 5, c.weight])].sort((a, b) => a - b);
export const PROMO = SET_PROMO ? `Акция −${money(SET_PROMO)}` : "";

export const priceHTML = (now, old, unit, badge) =>
	`<b>${now}</b>${old ? ` <s>${money(old)}</s>` : ""}${unit ? ` <span>${unit}</span>` : ""}${badge ? ` <em class="off">${badge}</em>` : ""}`;
