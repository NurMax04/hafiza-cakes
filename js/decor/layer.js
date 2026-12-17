/* Слой над сценой, на котором лежит декор: ягоды, коробочки, карточка с надписью */
import { stage } from "../core/dom.js";
import { calm } from "../core/util.js";

export const box = document.createElement("div");
box.className = "deco";
stage.append(box);

/* убрать элемент: плавно растворить и удалить */
export const drop = e => {
	if (calm) return e.remove();
	e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: "forwards" }).onfinish = () => e.remove();
};
