/* Спрайт: одна вырезанная картинка на сцене */
import { stage } from "../core/dom.js";
import { S, L } from "../core/state.js";
import { src } from "../core/assets.js";
import { META, PAD, SCALE } from "../data/images.js";
import { wake } from "./loop.js";

export class Sprite {
	constructor(file, high) {
		const e = (this.el = document.createElement("div"));
		e.className = "cake";
		e.sprite = this;
		this.vis = false;
		this.z = this.o = null;
		const i = (this.img = new Image());
		i.alt = "";
		i.decoding = "async";
		i.draggable = false;
		if (high !== undefined) i.fetchPriority = high ? "high" : "low";
		e.append(i);
		stage.append(e);
		this.set(file);
	}

	set(file) {
		this.file = file;
		const [W, H, w, h] = META[file];
		this.W = W;
		this.H = H;
		this.w = w;
		this.h = h;
		this.n = (SCALE[file] || 1) / Math.sqrt(w * h) / Math.pow(w / h, 0.18); // одинаковая «масса» на глаз
		this.img.src = src(file);
		this.ready = false;
		const i = this.img;
		const done = () => {
			if (this.file === file) {
				this.ready = true;
				wake();
			}
		};
		this.wait = i.decode ? i.decode().then(done, done) : new Promise(r => (i.onload = i.onerror = () => { done(); r(); }));
		this.fit();
	}

	/* слой точка в точку повторяет файл картинки: видеокарта масштабирует оригинал один раз,
	   без потери резкости и лишней памяти */
	fit() {
		if (!L.dpr) return;
		const f = (this.f = 1 / L.dpr), s = this.el.style;
		this.ox = (PAD.L + this.w / 2) * f;
		this.oy = (PAD.T + this.h / 2) * f;
		s.width = this.W * f + "px";
		s.height = this.H * f + "px";
		s.transformOrigin = `${this.ox}px ${this.oy}px`;
	}

	/* всё, что лежит на торте (свечи, надпись), живёт в координатах картинки;
	   масштаб этому слою даёт CSS (.over, переменная --f) */
	over() {
		if (!this.top) {
			this.top = document.createElement("div");
			this.top.className = "over";
			this.el.append(this.top);
		}
		return this.top;
	}

	/* поставить на сцену: x, y, масштаб, наклон, слой, прозрачность.
	   Эти значения меняются каждый кадр, поэтому пишутся прямо в style, в CSS-файл их не вынести */
	put(x, y, s, r, z, o) {
		const k = s * this.n, st = this.el.style;
		this.x = x;
		this.y = y;
		this.s = k;
		if (!this.ready) o = 0;
		const vis = o > 0.01 && x + this.w * k > -60 && x - this.w * k < S.VW + 60;
		if (vis !== this.vis) {
			this.vis = vis;
			this.el.classList.toggle("vis", vis);
		}
		if (!vis) return;
		st.transform = `translate3d(${(x - this.ox).toFixed(2)}px,${(y - this.oy).toFixed(2)}px,0) rotate(${r.toFixed(2)}deg) scale(${(k / this.f).toFixed(4)})`;
		if (z !== this.z) st.zIndex = this.z = z;
		o = o >= 0.995 ? 1 : Math.round(o * 100) / 100;
		if (o !== this.o) st.opacity = this.o = o;
	}
}
