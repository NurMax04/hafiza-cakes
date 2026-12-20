/* Управление: перетаскивание, колесо мыши, клавиши */
import { $, stage, tape } from "../core/dom.js";
import { clamp, mix } from "../core/util.js";
import { S, L } from "../core/state.js";
import { pos, ring, inside } from "../engine/spring.js";
import { wake } from "../engine/loop.js";
import { near, centre, go } from "../home/names.js";
import { openItem, closeItem, turnTo, nearRing } from "../detail/card.js";

/* el: что тянем; spring: чью пружину двигаем; unit: сколько пикселей на одну позицию; tap: если не тянули, а нажали */
function bindDrag(el, spring, unit, tap) {
	el.addEventListener("pointerdown", e => {
		if (e.button || !spring()) return;
		S.drag = {
			id: e.pointerId, x: e.clientX, y: e.clientY, v0: spring().v, moved: false, hit: e.target.closest(".cake"),
			lx: e.clientX, lt: e.timeStamp, vel: 0, el, spring: spring(),
		};
	});
	el.addEventListener("pointermove", e => {
		const drag = S.drag;
		if (!drag || drag.id !== e.pointerId || drag.el !== el) return;
		const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
		if (!drag.moved) {
			if (Math.abs(dx) < 6 || Math.abs(dy) > Math.abs(dx) * 1.4) return;
			drag.moved = true;
			S.free = false;
			el.setPointerCapture(e.pointerId);
			document.body.classList.add("dragging");
		}
		const u = unit(), s = drag.spring, dtm = Math.max(1, e.timeStamp - drag.lt);
		drag.vel = mix(drag.vel, (-(e.clientX - drag.lx) / u / dtm) * 1000, 0.4);
		drag.lx = e.clientX;
		drag.lt = e.timeStamp;
		s.v = drag.v0 - dx / u;
		s.to = s.v + 0.0001;
		s.s = 0;
		wake();
	});
	const up = e => {
		const drag = S.drag;
		if (!drag || drag.id !== e.pointerId || drag.el !== el) return;
		const g = drag;
		S.drag = null;
		document.body.classList.remove("dragging");
		if (g.moved) {
			const s = g.spring, v = e.timeStamp - g.lt > 90 ? 0 : g.vel;
			s.s = v;
			const to = Math.round(s.v + clamp(v * 0.22, -4, 4));
			s === ring ? turnTo(to) : go(to);
		} else if (e.type === "pointerup" && tap) tap(g, e);
	};
	el.addEventListener("pointerup", up);
	el.addEventListener("pointercancel", up);
}

let wheelSum = 0, wheelT = 0;

export function initGestures() {
	/* рулетка: тянем любую картинку, нажатие на боковую выводит её вперёд, на центральную открывает */
	bindDrag(stage, () => (inside() ? null : pos), () => S.VW * (S.phone ? 0.5 : 0.27), g => {
		const i = g.hit ? S.cakes.indexOf(g.hit.sprite) : -1;
		if (i < 0 || inside()) return;
		const to = near(i);
		if (Math.round(pos.to) === to) openItem(i);
		else go(to);
	});
	/* лента с делениями */
	bindDrag(tape, () => pos, () => 72, (g, e) => {
		const r = tape.getBoundingClientRect();
		go(pos.v + (e.clientX - r.left - r.width / 2) / 72);
	});
	/* поворотный круг в открытой карточке */
	bindDrag($("turn"), () => (S.opened && S.opened.M ? ring : null), () => L.rx * 1.1, (g, e) => {
		// нажали на боковой вариант: он выходит вперёд
		const { opened, cakes, variants } = S;
		let best = null;
		const all = opened.shelf ? cakes.slice(0, opened.M).map((s, i) => [s, i]) : [...variants.map(v => [v, v.idx]), [cakes[opened.i], opened.home]];
		for (const [v, i] of all) {
			const w = (v.w * v.s) / 2, h = (v.h * v.s) / 2;
			if (Math.abs(e.clientX - v.x) < w && Math.abs(e.clientY + S.sy - v.y) < h && (!best || +v.el.style.zIndex > +best[0].el.style.zIndex)) best = [v, i];
		}
		if (best) turnTo(nearRing(best[1]));
	});

	addEventListener("wheel", e => {
		if ($("order").open || e.ctrlKey) return;
		if (inside() && (S.phone || e.target.closest(".panel") || !S.opened.M)) return;
		const now = performance.now();
		if (now - wheelT > 220) wheelSum = 0;
		wheelT = now;
		wheelSum += Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
		if (Math.abs(wheelSum) > 60) {
			const s = Math.sign(wheelSum);
			wheelSum = 0;
			inside() ? turnTo(Math.round(ring.to) + s) : !S.free && go(pos.to + s);
		}
	}, { passive: true });

	addEventListener("keydown", e => {
		if ($("order").open || (e.target.tagName === "INPUT" && e.key !== "Escape")) return;
		const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
		if (e.key === "Escape" && inside()) return closeItem();
		if (inside()) {
			if (S.opened.M && (e.key === "ArrowRight" || e.key === "ArrowLeft") && !e.target.closest(".seg")) {
				e.preventDefault();
				turnTo(Math.round(ring.to) + d);
			}
			return;
		}
		if (d && !e.target.closest(".seg")) {
			e.preventDefault();
			go(pos.to + d);
		}
		if (e.key === "Enter" && e.target === tape) openItem(centre());
	});
}
