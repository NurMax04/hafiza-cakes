/* В простое заранее раскодируем то, что понадобится при открытии, и соседние разделы */
import { S } from "../core/state.js";
import { src } from "../core/assets.js";
import { SECTIONS, filesOf } from "../core/sections.js";
import { centre } from "./names.js";
import { rehearse } from "../detail/card.js";

const warm = new Map();
let restT = 0;
const saver = navigator.connection && navigator.connection.saveData;

function heat(f) {
	if (warm.has(f)) return;
	const i = new Image();
	i.decoding = "async";
	i.src = src(f);
	warm.set(f, i);
	if (i.decode) i.decode().catch(() => {});
	if (warm.size > 26) warm.delete(warm.keys().next().value);
}

/* вызывается, когда рулетка остановилась */
export function rest() {
	clearTimeout(restT);
	if (S.opened || saver) return;
	const idle = window.requestIdleCallback || (f => setTimeout(f, 1));
	restT = setTimeout(() => idle(() => {
		if (S.opened || S.free) return;
		const i = centre();
		filesOf(S.items[i]).forEach(heat);
		rehearse(i);
		restT = setTimeout(() => idle(() => {
			if (!S.opened) for (const k in SECTIONS) if (k !== S.sec) SECTIONS[k].forEach(i => heat(i.file));
		}), 1800);
	}), 260);
}
