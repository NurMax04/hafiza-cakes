/* Разделы: Торты, Клубника, Бенто. Старые картинки уезжают, новые вкатываются */
import { $, $$, tape } from "../core/dom.js";
import { mod, calm, esc } from "../core/util.js";
import { S } from "../core/state.js";
import { thumb } from "../core/assets.js";
import { SECTIONS, START } from "../core/sections.js";
import { pos, open, inside } from "../engine/spring.js";
import { Sprite } from "../engine/sprite.js";
import { wake } from "../engine/loop.js";
import { setTints, tintNow, tintAt, crossfade, resetBg, settleTint } from "../engine/background.js";
import { buildNames, centre } from "./names.js";
import { finishClose } from "../detail/card.js";

export function showSection(name, at, quiet) {
	if (inside()) {
		document.body.classList.remove("is-open");
		open.jump(0);
	}
	if (S.opened) finishClose();
	if (name === S.sec && S.cakes.length && at === undefined) return;
	const old = S.cakes.length ? tintNow() : null;
	S.cakes.forEach(s => {
		if (calm || quiet) return s.el.remove();
		s.el.animate([{ translate: "0 0", opacity: 1 }, { translate: "-26vw 14vh", opacity: 0 }], { duration: 300, easing: "ease-in", fill: "forwards" }).onfinish = () => s.el.remove();
	});
	S.sec = name;
	S.items = SECTIONS[name];
	S.N = S.items.length;
	setTints(S.items);
	S.cur = -1;
	S.free = false;
	buildNames();
	if (!quiet) crossfade(old);
	const s = at === undefined ? START[name] : at, N = S.N;
	resetBg();
	pos.jump(s);
	if (!calm && at === undefined) pos.v = s - Math.min(4.2, N / 2 + 0.6);
	const far = i => Math.abs(mod(i - s + N / 2, N) - N / 2);
	S.cakes = S.items.map((it, i) => new Sprite(it.file, far(i) <= 2));
	/* вкатываем, когда ближайшие картинки уже раскодированы: иначе телефон делает это прямо в кадре */
	const mine = S.cakes;
	S.hold = true;
	Promise.race([Promise.all(mine.filter((_, i) => far(i) <= 2).map(c => c.wait)), new Promise(r => setTimeout(r, 900))]).then(() => {
		if (mine === S.cakes) {
			S.hold = false;
			wake();
		}
	});
	$("grid").innerHTML = S.items.map((it, i) => `<button type="button" data-i="${i}" aria-label="${esc(it.name)}"><img src="${thumb(it.file)}" alt="" loading="lazy"></button>`).join("");
	$("grid").style.setProperty("--cols", Math.min(5, N <= 6 ? 3 : 5));
	tape.setAttribute("aria-valuemax", N);
	$$("#tabs button").forEach(b => b.setAttribute("aria-current", b.dataset.sec === name ? "page" : "false"));
	settleTint(tintAt(s));
	wake();
}

export function initTabs() {
	$("tabs").addEventListener("click", e => {
		const b = e.target.closest("button");
		if (!b) return;
		const was = inside();
		if (b.dataset.sec === S.sec && !was) return;
		showSection(b.dataset.sec, b.dataset.sec === S.sec ? centre() : undefined);
		history[was ? "pushState" : "replaceState"]({ sec: S.sec }, "", S.sec === "cakes" ? location.pathname : "#" + S.sec);
	});
}
