/* Кнопка «Крутить рулетку»: несколько оборотов и остановка на случайной позиции */
import { $ } from "../core/dom.js";
import { mod, mix, calm } from "../core/util.js";
import { S } from "../core/state.js";
import { pos, inside } from "../engine/spring.js";
import { wake } from "../engine/loop.js";
import { near, centre, go } from "./names.js";

export function initSpin() {
	$("spin").addEventListener("click", () => {
		if (inside() || S.free) return;
		const N = S.N;
		let r;
		do r = Math.floor(Math.random() * N);
		while (r === centre());
		const turns = Math.max(2, Math.round(18 / N)); // короткую рулетку крутим больше раз, чтобы путь был одинаковым
		const end = near(r) + N * turns + (near(r) < pos.to ? N : 0), from = pos.v, t0 = performance.now(), T = 3200;
		if (calm) return go(near(r));
		S.free = true;
		const btn = $("spin"), mine = S.cakes;
		btn.disabled = true;
		const tick = now => {
			if (!S.free || mine !== S.cakes) {
				btn.disabled = false;
				return;
			}
			const t = Math.min(1, (now - t0) / T), e = 1 - Math.pow(1 - t, 4), v = mix(from, end, e);
			pos.s = (v - pos.v) * 60;
			pos.v = v;
			if (t < 1) requestAnimationFrame(tick);
			else {
				S.free = false;
				pos.jump(mod(end, N));
				btn.disabled = false;
				wake();
			}
		};
		requestAnimationFrame(tick);
		wake();
	});
}
