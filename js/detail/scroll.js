/* Прокрутка карточки на телефоне: сдвигаем всю сцену одним слоем, а не каждую картинку */
import { $, stage } from "../core/dom.js";
import { S } from "../core/state.js";
import { inside } from "../engine/spring.js";

const sheet = $("detail");
let sraf = 0, scrolled = false;

/* сдвинуть сцену вверх на y; smooth: плавно, это делает класс .glide */
export function shift(y, smooth) {
	S.sy = y;
	stage.classList.toggle("glide", !!smooth);
	stage.style.transform = y ? `translate3d(0,${-y}px,0)` : "";
}

/* при открытии новой карточки листаем наверх, если человек успел её прокрутить */
export function resetScroll() {
	if (!scrolled) return;
	sheet.scrollTop = 0;
	$("scroll").scrollTop = 0;
	scrolled = false;
}

export function initScroll() {
	$("scroll").addEventListener("scroll", () => { scrolled = true; }, { passive: true });
	sheet.addEventListener("scroll", () => {
		scrolled = true;
		if (S.phone && inside() && !sraf) {
			sraf = requestAnimationFrame(() => {
				sraf = 0;
				if (inside()) shift(Math.min(Math.round(sheet.scrollTop), S.VH));
			});
		}
	}, { passive: true });
}
