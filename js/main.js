(() => {
"use strict";
const $ = id => document.getElementById(id), $$ = s => [...document.querySelectorAll(s)];
const TAU = Math.PI * 2;
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const mod = (v, n) => ((v % n) + n) % n;
const mix = (a, b, t) => a + (b - a) * t;
const money = n => Math.round(n).toString().replace(/\B(?=(\d{3})+$)/g, " ") + " ₸";
const kg = w => String(w).replace(".", ",") + " кг";
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const VER = "?v=2";      // поменять, если заменили картинку с тем же именем
const src = f => `img/cakes/${f}.webp${VER}`;
const thumb = f => `img/thumbs/${f}.webp${VER}`;

/* ---------- цены и скидки ---------- */
/* цена за целый вес из прайса; 1,5 кг считается как середина между 1 и 2 */
const priceAt = (c, w) => { const a = Math.floor(w), b = Math.ceil(w), p = c.prices; return Math.round(mix(p[a - 1], p[b - 1], w - a) / 10) * 10; };
const oldCake = p => CAKE_OFF ? Math.round(p * CAKE_OLD / 10) * 10 : 0;
const weightsOf = c => [...new Set([1, 2, 3, 4, 5, c.weight])].sort((a, b) => a - b);
const PROMO = SET_PROMO ? `Акция −${money(SET_PROMO)}` : "";
const priceHTML = (now, old, unit, badge) => `<b>${now}</b>${old ? ` <s>${money(old)}</s>` : ""}${unit ? ` <span>${unit}</span>` : ""}${badge ? ` <em class="off">${badge}</em>` : ""}`;

/* ---------- разделы ---------- */
const shapeIdx = k => SHAPES.findIndex(s => s.key === k), colorIdx = k => COLORS.findIndex(s => s.key === k);
const SECTIONS = {
  cakes: CAKES.map(c => ({ kind: "cake", id: c.slug, c, name: c.name, file: `${c.slug}-${c.shape}`, tint: c.tint, open: "Открыть торт",
    price: () => { const p = priceAt(c, c.weight); return priceHTML(money(p), oldCake(p), `за ${kg(c.weight)}`, CAKE_OFF); } })),
  strawberry: [...SETS.map(s => ({ kind: "set", id: s.id, s, name: s.name, file: s.id, tint: s.tint, open: "Открыть сет",
      price: () => priceHTML(money(s.price - SET_PROMO), SET_PROMO && s.price, `за ${s.count}`, PROMO) })),
    { kind: "piece", id: "pieces", name: "Клубника поштучно", file: "pieces", tint: PIECE_TINT, open: "Набрать ягоды", price: () => priceHTML(`от ${money(Math.min(...PIECES.map(p => p.price)))}`, 0, "за штуку") }],
  bento: BENTO_SHOW.map(([size, color, tint]) => ({ kind: "bento", id: `${BENTO[size].key}-${color}`, size, color, name: BENTO[size].name, file: `${BENTO[size].key}-${color}`, tint, open: "Оформить бенто",
    price: () => priceHTML(money(BENTO[size].price), 0, `за ${BENTO[size].grams}`) })),
};
const START = { cakes: 1, strawberry: 2, bento: 0 };
let sec = "cakes", items = SECTIONS.cakes, N = items.length;

/* ---------- пружина ---------- */
class Spring {
  constructor(v, k = 90, d = 19) { this.v = this.to = v; this.s = 0; this.k = k; this.d = d; }
  step(dt) { this.s += (this.k * (this.to - this.v) - this.d * this.s) * dt; this.v += this.s * dt; if (Math.abs(this.to - this.v) < .0006 && Math.abs(this.s) < .004) { this.v = this.to; this.s = 0; } }
  get busy() { return this.v !== this.to || this.s !== 0; }
  jump(v) { this.v = this.to = v; this.s = 0; }
}
const pos = new Spring(0, 70, 17);       // что по центру (без границ, рулетка замкнута)
const open = new Spring(0, 64, 16);      // 0: рулетка, 1: карточка открыта
const ring = new Spring(0, 60, 14.5);    // какой вариант спереди
const size = new Spring(1, 130, 15);     // размер зависит от веса

let cur = -1, opened = null, st = null, drag = null, free = false, VW = 0, VH = 0, phone = false, L = {};
const inside = () => open.to === 1;
const order = load();

/* ---------- раскладка ---------- */
const PATH = {      // d: [x от ширины, y от высоты, масштаб, наклон]
  wide:  { "-4": [-.14,1.2,.1,-20], "-3": [-.03,1.06,.15,-18], "-2": [.115,.885,.25,-13], "-1": [.268,.735,.43,-8], 0: [.505,.455,1,0], 1: [.742,.265,.47,5], 2: [.892,.222,.28,8], 3: [1.0,.245,.17,10], 4: [1.14,.3,.1,12] },
  phone: { "-4": [-.9,1,.1,-18], "-3": [-.6,.92,.14,-16], "-2": [-.2,.82,.24,-13], "-1": [.14,.705,.4,-9], 0: [.5,.525,1,0], 1: [.865,.35,.4,7], 2: [1.16,.3,.26,9], 3: [1.5,.28,.16,10], 4: [1.8,.28,.1,12] },
};
const PT = [0, 0, 0, 0];      // один массив на все вызовы, чтобы не мусорить в памяти каждый кадр
function path(d) {
  const P = phone ? PATH.phone : PATH.wide, i = clamp(Math.floor(d), -4, 3), t = clamp(d - i, 0, 1), t2 = t * t, t3 = t2 * t;
  const p0 = P[Math.max(i - 1, -4)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(i + 2, 4)];
  for (let k = 0; k < 4; k++) PT[k] = .5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t3);
  return PT;
}
function layout() {
  VW = innerWidth; VH = innerHeight; phone = VW <= 900;
  if (phone) { const h = Math.min(VH * .54, VW >= 600 && VH >= 900 ? 600 : 460); L = { home: Math.min(VW * .72, VH * .34), S: Math.min(VW * .56, h * .5), cx: VW / 2, cy: 56 + (h - 56 - 84) * .6, rx: VW * .37, up: h * .27, h }; }
  else { const w = VW - clamp(VW * .34, 400, 500); L = { home: Math.min(VW * .355, VH * .58), S: Math.min(w * .5, VH * .52), cx: w * .5, cy: VH * .52, rx: w * .375, up: VH * .365, h: VH }; }
  L.dpr = Math.max(1, window.devicePixelRatio || 1);
  L.tape = tape.clientWidth; cakes.forEach(s => s.fit()); variants.forEach(s => s.fit());
  if (names.length) measure(); if (opened && opened.kind === "piece") pile(); decoDirty = true; wake();
}

/* ---------- спрайты ---------- */
const stage = $("stage"), tape = $("tape"), ticks = tape.firstElementChild;
let hold = false, decoDirty = true;
class Sprite {
  constructor(file, high) {
    const e = this.el = document.createElement("div"); e.className = "cake"; e.style.visibility = "hidden"; e.sprite = this; this.vis = false; this.z = this.o = null;
    const i = this.img = new Image(); i.alt = ""; i.decoding = "async"; i.draggable = false; if (high !== undefined) i.fetchPriority = high ? "high" : "low"; e.append(i); stage.append(e); this.set(file);
  }
  set(file) {
    this.file = file; const [W, H, w, h] = META[file]; this.W = W; this.H = H; this.w = w; this.h = h;
    this.n = 1 / Math.sqrt(w * h) / Math.pow(w / h, .18);      // одинаковая «масса» на глаз
    this.img.src = src(file); this.ready = false;
    const i = this.img, done = () => { if (this.file === file) { this.ready = true; wake(); } }; this.wait = i.decode ? i.decode().then(done, done) : new Promise(r => i.onload = i.onerror = () => { done(); r(); });
    this.fit();
  }
  /* слой точка в точку повторяет файл картинки: видеокарта масштабирует оригинал один раз, без потери резкости и лишней памяти */
  fit() {
    if (!L.dpr) return; const f = this.f = 1 / L.dpr, s = this.el.style; this.ox = (PAD.L + this.w / 2) * f; this.oy = (PAD.T + this.h / 2) * f;
    s.width = this.W * f + "px"; s.height = this.H * f + "px"; s.transformOrigin = `${this.ox}px ${this.oy}px`; if (this.top) this.top.style.transform = `scale(${f})`;
  }
  /* всё, что лежит на торте (свечи, надпись), живёт в координатах картинки */
  over() { if (!this.top) { this.top = document.createElement("div"); this.top.className = "over"; this.top.style.transform = `scale(${this.f})`; this.el.append(this.top); } return this.top; }
  put(x, y, s, r, z, o) {
    const k = s * this.n, st = this.el.style; this.x = x; this.y = y; this.s = k; if (!this.ready) o = 0;
    const vis = o > .01 && x + this.w * k > -60 && x - this.w * k < VW + 60; if (vis !== this.vis) { this.vis = vis; st.visibility = vis ? "" : "hidden"; } if (!vis) return;
    st.transform = `translate3d(${(x - this.ox).toFixed(2)}px,${(y - this.oy).toFixed(2)}px,0) rotate(${r.toFixed(2)}deg) scale(${(k / this.f).toFixed(4)})`;
    if (z !== this.z) st.zIndex = this.z = z; o = o >= .995 ? 1 : Math.round(o * 100) / 100; if (o !== this.o) st.opacity = this.o = o;
  }
}
let cakes = [];         // всё, что крутится на рулетке раздела
let variants = [];      // варианты открытой карточки (формы торта, цвета бенто)

/* ---------- фон ---------- */
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const metaTint = document.querySelector("meta[name=theme-color]"), [bgA, bgB, bgC] = $$("#bg i"); let TINT = [], bgI = null, bgO = -1;
const css = c => `rgb(${c.map(Math.round).join(",")})`;
const tintNow = () => { const a = Math.floor(pos.v), t = pos.v - a, e = t * t * (3 - 2 * t); return TINT[mod(a, N)].map((v, i) => mix(v, TINT[mod(a + 1, N)][i], e)); };
function paint() {
  const a = Math.floor(pos.v), t = pos.v - a, e = Math.round(t * t * (3 - 2 * t) * 200) / 200;
  if (a !== bgI) { bgI = a; bgA.style.backgroundColor = css(TINT[mod(a, N)]); bgB.style.backgroundColor = css(TINT[mod(a + 1, N)]); }
  if (e !== bgO) bgB.style.opacity = bgO = e;
}
/* цвет панели и адресной строки меняем один раз, а не каждый кадр */
let tintKey = "";
function settleTint(c = TINT[mod(Math.round(pos.to), N)]) { const s = css(c); if (s === tintKey) return; tintKey = s; document.documentElement.style.setProperty("--tint", s); metaTint.content = s; }

/* ---------- кадр ---------- */
let raf = 0, last = 0;
function wake() { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } }
function frame(t) {
  const dt = Math.min(.05, last ? (t - last) / 1000 : .016), n = Math.ceil(dt / .008), h = dt / n; last = t;
  if (calm) { open.jump(open.to); ring.jump(ring.to); size.jump(size.to); if (!free && !hold) pos.jump(pos.to); }
  else for (let i = 0; i < n; i++) { if (open.busy) open.step(h); if (ring.busy) ring.step(h); if (size.busy) size.step(h); if (!free && !hold && pos.busy) pos.step(h); }
  draw();
  if (free || open.busy || ring.busy || size.busy || (!hold && pos.busy) || (drag && drag.moved)) raf = requestAnimationFrame(frame); else { raf = 0; if (!open.to && opened) finishClose(); if (!hold) { settleTint(); announce(); rest(); } }
}
const QA = {}, QB = {};
function draw() {
  const o = clamp(open.v, 0, 1.06), lean = clamp(pos.s * .9, -9, 9), K = opened && opened.kind;
  if (!hold) for (let i = 0; i < cakes.length; i++) {
    const d = mod(i - pos.v + N / 2, N) - N / 2, mine = opened && i === opened.i, seated = opened && (K === "set" ? i < opened.M : mine && K !== "piece");
    let a = clamp(Math.min(4, N / 2) - Math.abs(d), 0, 1); if (!seated && !mine) a *= clamp(1 - o * 1.7, 0, 1);
    if (a <= .01 && !seated) { cakes[i].put(0, 0, 0, 0, 0, 0); continue; }
    path(clamp(d * (mine || seated ? 1 : 1 + o * .8), -4, 4));
    let x = PT[0] * VW, y = PT[1] * VH, s = PT[2] * L.home, r = PT[3] + lean * (1 - o), z = 30 - Math.round(Math.abs(d) * 4);
    if (seated) {
      const q = seat(K === "set" ? i : opened.home, 0, QA);
      x = mix(x, q.x, o); y = mix(y, q.y, o); s = mix(s, q.s * q.grow, o); r *= 1 - o; z = o > .5 ? q.z : K === "set" ? z : 40; a = Math.max(a, clamp(o, 0, 1));
    } else if (mine) { x = mix(x, L.cx, o); y = mix(y, L.cy, o); s = mix(s, L.S * .7, o); a = clamp(1 - o * 1.5, 0, 1); }
    cakes[i].put(x, y, s, r, z, a);
  }
  if (variants.length) { const k = clamp(o * 1.15 - .1, 0, 1), a = clamp(o * 2.4 - .5, 0, 1), f = seat(opened.home, 0, QB);      // остальные варианты выезжают из-за главного
    for (const v of variants) { const q = seat(v.idx, (1 - o) * 1.3, QA); v.put(mix(f.x, q.x, k), mix(f.y, q.y, k), q.s * q.grow * mix(.45, 1, k), 0, q.z, a); } }
  if (opened) deco(o); paint();
  if (o < .99) { const x = mod(L.tape / 2 - pos.v * 72, 72); ticks.style.transform = `translate3d(${x.toFixed(1)}px,0,0)`; }
  const n = mod(Math.round(pos.v), N); if (n !== cur) setCur(n);
}
/* место варианта idx на поворотном круге */
function seat(idx, extra, q) {
  const M = opened.M, a = (idx - ring.v + extra) * TAU / M, depth = (Math.cos(a) + 1) / 2;
  q.x = L.cx + Math.sin(a) * L.rx; q.y = L.cy - L.up * Math.pow(1 - depth, 1.5); q.s = (.25 + .75 * Math.pow(depth, M > 4 ? 3.6 : 2.4)) * L.S * 1.06;
  q.grow = mix(1, size.v, depth * depth); q.z = 20 + Math.round(depth * 30); return q;
}

/* ---------- первый экран ---------- */
/* названия всех позиций раздела лежат готовыми, при смене только переключаем видимость */
let names = [], tall = [];
function buildNames() {
  $("names").innerHTML = items.map(it => {
    const words = it.name.replace(/(^| )(\S) /g, "$1$2\u00a0").split(" "), fit = Math.min(1, 8.4 / Math.max(...words.map(w => w.length))).toFixed(3);      // предлог не отрываем от слова
    return `<div class="nm"><div class="big" style="--fit:${fit}">${words.map(w => `<span><i>${esc(w)}</i></span>`).join(" ")}</div><p class="price">${it.price()}</p></div>`; }).join("");
  names = [...$("names").children]; measure();
}
function measure() { tall = phone ? [] : names.map(e => e.offsetHeight); if (cur >= 0) placeBtn(); }
function placeBtn() { $("h-open").style.transform = phone || !tall.length ? "" : `translate3d(0,${tall[cur]}px,0)`; }
const put = (el, t) => { if (el.textContent !== t) el.textContent = t; };
function setCur(n) {
  const was = cur; cur = n;
  if (cakes[was]) cakes[was].el.classList.remove("on"); if (cakes[n]) cakes[n].el.classList.add("on");
  if (names[was]) names[was].classList.remove("now"); names[n].classList.add("now");
  if (!calm && Math.abs(pos.s) < 5) names[n].querySelectorAll("i").forEach((e, k) => e.animate([{ transform: "translateY(115%)" }, { transform: "none" }], { duration: 420, delay: k * 45, easing: "cubic-bezier(.2,.8,.2,1)", fill: "backwards" }));
  put($("h-open"), items[n].open); put($("h-count"), `${n + 1} из ${N}`); placeBtn();
  if (!phone) { const g = $("grid"), p = g.querySelector("[aria-current=true]"); if (p) p.setAttribute("aria-current", false); if (g.children[n]) g.children[n].setAttribute("aria-current", true); }
}
/* для экранного диктора: один раз, когда рулетка остановилась */
function announce() { put($("h-name"), items[cur].name); tape.setAttribute("aria-valuenow", cur + 1); tape.setAttribute("aria-valuetext", items[cur].name); }
const near = i => pos.to + mod(i - pos.to + N / 2, N) - N / 2;
const centre = () => mod(Math.round(pos.to), N);
const go = to => { free = false; pos.to = Math.round(to); wake(); };
$("grid").addEventListener("click", e => { const b = e.target.closest("button"); if (b) go(near(+b.dataset.i)); });
$("h-open").addEventListener("click", () => openItem(centre()));

/* в простое заранее раскодируем то, что понадобится при открытии, и соседние разделы */
const warm = new Map(); let restT = 0, saver = navigator.connection && navigator.connection.saveData;
function heat(f) { if (warm.has(f)) return; const i = new Image(); i.decoding = "async"; i.src = src(f); warm.set(f, i); if (i.decode) i.decode().catch(() => {}); if (warm.size > 26) warm.delete(warm.keys().next().value); }
const filesOf = it => it.kind === "cake" ? SHAPES.map(s => `${it.c.slug}-${s.key}`) : it.kind === "bento" ? COLORS.map(s => `${BENTO[it.size].key}-${s.key}`) : [];
function rest() {
  clearTimeout(restT); if (opened || saver) return; const idle = window.requestIdleCallback || (f => setTimeout(f, 1));
  restT = setTimeout(() => idle(() => { if (opened || free) return; const i = centre(); filesOf(items[i]).forEach(heat); rehearse(i);
    restT = setTimeout(() => idle(() => { if (!opened) for (const k in SECTIONS) if (k !== sec) SECTIONS[k].forEach(i => heat(i.file)); }), 1800); }), 260);
}

/* раздел: старые картинки уезжают, новые вкатываются */
function showSection(name, at, quiet) {
  if (inside()) { document.body.classList.remove("is-open"); open.jump(0); }
  if (opened) finishClose();
  if (name === sec && cakes.length && at === undefined) return;
  const old = cakes.length ? tintNow() : null;
  cakes.forEach(s => { if (calm || quiet) return s.el.remove(); s.el.animate([{ translate: "0 0", opacity: 1 }, { translate: "-26vw 14vh", opacity: 0 }], { duration: 300, easing: "ease-in", fill: "forwards" }).onfinish = () => s.el.remove(); });
  sec = name; items = SECTIONS[name]; N = items.length; TINT = items.map(i => rgb(i.tint)); cur = -1; free = false; buildNames();
  if (!quiet && !calm && bgI !== null) { bgC.style.backgroundColor = css(old); bgC.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 450, easing: "ease-out" }); }
  const s = at === undefined ? START[name] : at; bgI = null; pos.jump(s); if (!calm && at === undefined) pos.v = s - Math.min(4.2, N / 2 + .6);
  const far = i => Math.abs(mod(i - s + N / 2, N) - N / 2); cakes = items.map((it, i) => new Sprite(it.file, far(i) <= 2));
  /* вкатываем, когда ближайшие картинки уже раскодированы: иначе телефон делает это прямо в кадре */
  const mine = cakes; hold = true; Promise.race([Promise.all(mine.filter((_, i) => far(i) <= 2).map(c => c.wait)), new Promise(r => setTimeout(r, 900))]).then(() => { if (mine === cakes) { hold = false; wake(); } });
  $("grid").innerHTML = items.map((it, i) => `<button type="button" data-i="${i}" aria-label="${esc(it.name)}"><img src="${thumb(it.file)}" alt="" loading="lazy"></button>`).join("");
  $("grid").style.setProperty("--cols", Math.min(5, N <= 6 ? 3 : 5)); tape.setAttribute("aria-valuemax", N);
  $$("#tabs button").forEach(b => b.setAttribute("aria-current", b.dataset.sec === name ? "page" : "false"));
  settleTint(TINT[mod(s, N)]); wake();
}
$("tabs").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; const was = inside(); if (b.dataset.sec === sec && !was) return;
  showSection(b.dataset.sec, b.dataset.sec === sec ? centre() : undefined); history[was ? "pushState" : "replaceState"]({ sec }, "", sec === "cakes" ? location.pathname : "#" + sec); });

$("spin").addEventListener("click", () => {
  if (inside() || free) return;
  let r; do r = Math.floor(Math.random() * N); while (r === centre());
  const turns = N > 6 ? 2 : 3, end = near(r) + N * turns + (near(r) < pos.to ? N : 0), from = pos.v, t0 = performance.now(), T = 3200;
  if (calm) return go(near(r));
  free = true; const btn = $("spin"), mine = cakes; btn.disabled = true;
  const tick = now => {
    if (!free || mine !== cakes) { btn.disabled = false; return; }
    const t = Math.min(1, (now - t0) / T), e = 1 - Math.pow(1 - t, 4), v = mix(from, end, e); pos.s = (v - pos.v) * 60; pos.v = v;
    if (t < 1) requestAnimationFrame(tick); else { free = false; pos.jump(mod(end, N)); btn.disabled = false; wake(); }
  };
  requestAnimationFrame(tick); wake();
});

/* ---------- перетаскивание, колесо, клавиши ---------- */
function bindDrag(el, spring, unit, tap) {
  el.addEventListener("pointerdown", e => {
    if (e.button || !spring()) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, v0: spring().v, moved: false, hit: e.target.closest(".cake"), lx: e.clientX, lt: e.timeStamp, vel: 0, el, spring: spring() };
  });
  el.addEventListener("pointermove", e => {
    if (!drag || drag.id !== e.pointerId || drag.el !== el) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved) { if (Math.abs(dx) < 6 || Math.abs(dy) > Math.abs(dx) * 1.4) return; drag.moved = true; free = false; el.setPointerCapture(e.pointerId); document.body.classList.add("dragging"); }
    const u = unit(), s = drag.spring, dtm = Math.max(1, e.timeStamp - drag.lt);
    drag.vel = mix(drag.vel, -(e.clientX - drag.lx) / u / dtm * 1000, .4); drag.lx = e.clientX; drag.lt = e.timeStamp;
    s.v = drag.v0 - dx / u; s.to = s.v + .0001; s.s = 0; wake();
  });
  const up = e => {
    if (!drag || drag.id !== e.pointerId || drag.el !== el) return; const g = drag; drag = null; document.body.classList.remove("dragging");
    if (g.moved) { const s = g.spring, v = e.timeStamp - g.lt > 90 ? 0 : g.vel; s.s = v; const to = Math.round(s.v + clamp(v * .22, -4, 4)); s === ring ? turnTo(to) : go(to); }
    else if (e.type === "pointerup" && tap) tap(g, e);
  };
  el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
}
bindDrag(stage, () => inside() ? null : pos, () => VW * (phone ? .5 : .27), g => {
  const i = g.hit ? cakes.indexOf(g.hit.sprite) : -1; if (i < 0 || inside()) return;
  const to = near(i); if (Math.round(pos.to) === to) openItem(i); else go(to);
});
bindDrag(tape, () => pos, () => 72, (g, e) => { const r = tape.getBoundingClientRect(); go(pos.v + (e.clientX - r.left - r.width / 2) / 72); });
bindDrag($("turn"), () => opened && opened.M ? ring : null, () => L.rx * 1.1, (g, e) => {      // нажали на боковой вариант: он выходит вперёд
  let best = null; const all = opened.kind === "set" ? cakes.slice(0, opened.M).map((s, i) => [s, i]) : [...variants.map(v => [v, v.idx]), [cakes[opened.i], opened.home]];
  for (const [v, i] of all) { const w = v.w * v.s / 2, h = v.h * v.s / 2; if (Math.abs(e.clientX - v.x) < w && Math.abs(e.clientY + sy - v.y) < h && (!best || +v.el.style.zIndex > +best[0].el.style.zIndex)) best = [v, i]; }
  if (best) turnTo(nearRing(best[1]));
});
let wheelSum = 0, wheelT = 0;
addEventListener("wheel", e => {
  if ($("order").open || e.ctrlKey) return;
  if (inside() && (phone || e.target.closest(".panel") || !opened.M)) return;
  const now = performance.now(); if (now - wheelT > 220) wheelSum = 0; wheelT = now;
  wheelSum += Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
  if (Math.abs(wheelSum) > 60) { const s = Math.sign(wheelSum); wheelSum = 0; inside() ? turnTo(Math.round(ring.to) + s) : !free && go(pos.to + s); }
}, { passive: true });
addEventListener("keydown", e => {
  if ($("order").open || e.target.tagName === "INPUT" && e.key !== "Escape") return; const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
  if (e.key === "Escape" && inside()) return closeItem();
  if (inside()) { if (opened.M && (e.key === "ArrowRight" || e.key === "ArrowLeft") && !e.target.closest(".seg")) { e.preventDefault(); turnTo(Math.round(ring.to) + d); } return; }
  if (d) { e.preventDefault(); go(pos.to + d); }
  if (e.key === "Enter" && e.target === tape) openItem(centre());
});

/* ---------- карточка изнутри ---------- */
const btns = (list, f) => list.map(f).join("");
$("addons").innerHTML = btns(ADDONS, (a, i) => `<button type="button" data-i="${i}" aria-pressed="false"><img src="img/bits/${a.key}.webp" alt=""><b>${a.name}</b><span>${a.amount}</span><span>+${money(a.price)}</span></button>`);
const pic = (d, i) => `<button type="button" data-i="${i}" aria-pressed="false"><img src="img/decor/${d.photo}.jpg" alt="" loading="lazy" decoding="async">${d.name}</button>`;
$("toppers").innerHTML = btns(TOPPERS, pic); $("candles").innerHTML = btns(CANDLES, pic);
$("w-off").textContent = CAKE_OFF && `скидка ${CAKE_OFF}`; $("w-off").hidden = !CAKE_OFF;
$("rows").innerHTML = btns(PIECES, p => `<div class="row"><img src="img/bits/${p.key}.webp" alt=""><div><b>${p.name}</b><span>${money(p.price)} за штуку</span></div>
  <div class="step" role="group" aria-label="${p.name}, количество"><button type="button" data-k="${p.key}" data-d="-1" aria-label="Меньше">−</button><output>0</output><button type="button" data-k="${p.key}" data-d="1" aria-label="Больше">+</button></div></div>`);

/* переключатель с бегунком: вес, размер, начинка */
function seg(id, labels, pick) {
  const box = $(id); box.innerHTML = "<i></i>" + labels.map((l, i) => `<button type="button" role="radio" data-i="${i}">${l}</button>`).join("");
  if (!box.ready) { box.ready = true;
    box.addEventListener("click", e => { const b = e.target.closest("button"); if (b) box.pick(+b.dataset.i); });
    box.addEventListener("keydown", e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); const b = [...box.querySelectorAll("button")], i = clamp(b.indexOf(document.activeElement) + d, 0, b.length - 1); b[i].focus(); box.pick(i); }); }
  box.pick = pick;
}
function segSet(id, i) {
  const b = [...$(id).querySelectorAll("button")], k = $(id).firstChild; b.forEach((e, n) => { e.setAttribute("aria-checked", n === i); e.tabIndex = n === i || (i < 0 && !n) ? 0 : -1; });
  k.style.width = `calc((100% - 8px)/${b.length})`; k.style.transform = `translateX(${Math.max(i, 0) * 100}%)`; k.style.opacity = i < 0 ? 0 : 1;
}

const nearRing = i => ring.to + mod(i - ring.to + opened.M / 2, opened.M) - opened.M / 2;
function turnTo(to) {
  ring.to = to; st.sel = mod(to, opened.M); st.own = false;
  if (opened.kind === "set") { opened.i = st.sel; opened.it = items[st.sel]; pos.to = near(st.sel); settleTint(); info(); history.replaceState({ item: opened.it.id }, "", "#" + opened.it.id); }
  sync(); wake();
}
const bentoScale = s => s ? 1.02 : .92;
const weightScale = w => .80 + .052 * w;
/* что выбрано в карточке, пока человек ничего не трогал */
function state(i) {
  const it = items[i], K = it.kind, c = it.c; opened = { i, it, kind: K, M: { cake: 4, set: SETS.length, bento: COLORS.length, piece: 0 }[K], home: K === "cake" ? shapeIdx(c.shape) : K === "bento" ? colorIdx(it.color) : K === "set" ? i : 0 };
  st = { sel: opened.home, other: false, own: false };
  if (K === "cake") Object.assign(st, { weight: c.weight, add: new Set(), top: null, can: null });
  if (K === "set") st.qty = 1;
  if (K === "bento") Object.assign(st, { size: it.size, text: "", fill: -1 });
  if (K === "piece") Object.assign(st, { dark: 5, white: 5 });
}
/* разметка карточки под этот товар */
function dress() {
  const { it, kind: K } = opened, c = it.c;
  if (K === "cake") { const ws = weightsOf(c); seg("weights", ws.map(w => `${String(w).replace(".", ",")} кг`), n => { st.weight = ws[n]; size.to = weightScale(st.weight); size.s += .4; sync(); wake(); }); }
  if (K === "bento") { $("words").value = "";
    seg("sizes", BENTO.map(b => `${b.grams}<small>${money(b.price)}</small>`), n => { if (n === st.size) return; st.size = n; size.to = bentoScale(n); size.s += n ? 1 : -1; [...variants, cakes[opened.i]].forEach(v => v.set(`${BENTO[n].key}-${COLORS[v.idx ?? opened.home].key}`)); info(); sync(); wake(); });
    seg("fills", FILLINGS, n => { st.fill = st.fill === n ? -1 : n; sync(); }); }
  const files = filesOf(it); chips(files.length ? files : null); info();
  $$("[data-for]").forEach(e => e.hidden = e.dataset.for !== K); $("other").hidden = K !== "cake" && K !== "bento";
  $("other").textContent = K === "bento" ? "Нужен свой рисунок, обсудим в чате" : "Нужен другой декор, обсудим в чате";
  $("sum").val = 0; panel(); dressed = it.id;
}
/* панель собираем в простое, пока человек смотрит на рулетку: при нажатии останется только показать */
let dressed = "";
function rehearse(i) { if (opened || dressed === items[i].id) return; state(i); dress(); opened = st = null; }
function openItem(i, push = true) {
  if (inside()) return; if (opened) finishClose(); free = false; pos.to = near(i); state(i);
  const { it, kind: K } = opened; if (dressed !== it.id) dress(); dressed = "";
  size.jump(K === "cake" ? weightScale(it.c.weight) : K === "set" ? .94 : K === "bento" ? bentoScale(it.size) : 1); ring.jump(opened.home);
  if (K === "bento") document.fonts.load("40px Pacifico", "Аяқ").then(() => { if (opened && opened.kind === "bento" && st.text) { live.text = ""; renderDeco(); } });
  filesOf(it).forEach((f, idx) => { if (idx !== opened.home) { const v = new Sprite(f); v.idx = idx; variants.push(v); } });
  if (scrolled) { sheet.scrollTop = 0; $("scroll").scrollTop = 0; scrolled = false; }
  document.body.classList.add("is-open"); settleTint(); shift(0); open.to = 1; renderDeco(); wake();
  setTimeout(() => { if (inside() && !document.activeElement.closest(".detail")) $(phone ? "close-top" : "close").focus({ preventScroll: true }); }, 1000);
  if (push) history.pushState({ item: it.id }, "", "#" + it.id);
}
/* маленькие кнопки под кругом */
function chips(files) {
  const K = opened.kind, list = K === "cake" ? SHAPES : K === "bento" ? COLORS : K === "set" ? SETS : [];
  $("shapes").innerHTML = list.map((s, i) => `<button type="button" data-i="${i}"><img src="${thumb(files ? files[i] : s.id)}" alt="" decoding="async">${s.name}</button>`).join("") +
    (K === "cake" ? `<button type="button" id="own"><svg viewBox="0 0 40 40" aria-hidden="true"><path d="M8 24c-3-8 5-16 12-13 5 2 8-2 11 2 4 6 1 16-7 18-7 2-13 0-16-7z" stroke-dasharray="4 4"/></svg>Своя форма</button>` : "");
}
/* название, текст и факты */
function info() {
  const it = opened.it, K = opened.kind, fact = rows => $("d-facts").innerHTML = rows.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join("");
  $("d-price").hidden = K !== "set";
  const title = K === "bento" ? BENTO[st.size].name : it.name; $("d-name").textContent = title;
  $("d-name").style.setProperty("--fit", Math.min(1, 9.4 / Math.max(...title.split(" ").map(w => w.length))).toFixed(3));
  if (K === "cake") { $("d-text").textContent = it.c.text; fact([["Начинка", it.c.filling], ["На фото", `${kg(it.c.weight)}, ${SHAPES[opened.home].name.toLowerCase()}`]]); }
  if (K === "set") { $("d-price").innerHTML = it.price(); $("d-text").textContent = SET_TEXT; fact([["Внутри", it.s.items], ["Шоколад", "бельгийский, 100%"], ["Входит в цену", "упаковка и пакет"]]); }
  if (K === "piece") { $("d-text").textContent = PIECE_TEXT; fact([["Шоколад", "бельгийский, 100%"]]); }
  if (K === "bento") { const b = BENTO[st.size]; $("d-text").textContent = b.text; fact([["Вес", b.grams], ["В комплекте", b.kit]]);
    $$("#shapes [data-i] img").forEach((g, i) => g.src = thumb(`${b.key}-${COLORS[i].key}`)); }
}
function closeItem(pop) {
  if (!inside()) return; if (!pop && history.state && history.state.item) return history.back();
  document.body.classList.remove("is-open");
  if (opened.kind !== "set" && opened.M) ring.to = nearRing(opened.home);
  size.to = 1; if (opened.kind === "bento") cakes[opened.i].set(opened.it.file);
  strip(); shift(0, true); open.to = 0; wake(); setTimeout(() => { if (!inside() && document.activeElement === document.body) $("h-open").focus({ preventScroll: true }); }, 1000);
}
function finishClose() { strip(); variants.forEach(v => v.el.remove()); variants = []; if (opened && opened.kind === "bento") cakes[opened.i].set(opened.it.file); opened = null; st = null; }
$("close").addEventListener("click", () => closeItem()); $("close-top").addEventListener("click", () => closeItem());
$("brand").addEventListener("click", e => { e.preventDefault(); if (inside()) return closeItem(); if (sec !== "cakes") { showSection("cakes"); history.replaceState({ sec }, "", location.pathname); } });
const find = id => { for (const k in SECTIONS) { const i = SECTIONS[k].findIndex(x => x.id === id); if (i >= 0) return [k, i]; } return null; };
addEventListener("popstate", e => { const s = e.state || {}; if (!s.item) { if (inside()) closeItem(true); if (s.sec && s.sec !== sec) showSection(s.sec); return; } const f = find(s.item); if (f && !inside()) { if (f[0] !== sec) showSection(f[0], f[1], true); openItem(f[1], false); } });
/* прокрутка карточки на телефоне: сдвигаем всю сцену одним слоем, а не каждую картинку */
let sy = 0, sraf = 0, scrolled = false;
function shift(y, smooth) { sy = y; stage.style.transition = smooth ? "transform .4s cubic-bezier(.2,.8,.2,1)" : ""; stage.style.transform = y ? `translate3d(0,${-y}px,0)` : ""; }
const sheet = $("detail"); $("scroll").addEventListener("scroll", () => { scrolled = true; }, { passive: true });
sheet.addEventListener("scroll", () => { scrolled = true; if (phone && inside() && !sraf) sraf = requestAnimationFrame(() => { sraf = 0; if (inside()) shift(Math.min(Math.round(sheet.scrollTop), VH)); }); }, { passive: true });

$("shapes").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; if (b.id === "own") { st.own = !st.own; return sync(); } turnTo(nearRing(+b.dataset.i)); });
$("addons").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; const i = +b.dataset.i; st.add.has(i) ? st.add.delete(i) : st.add.add(i); sync(); });
const one = (id, key) => $(id).addEventListener("click", e => { const b = e.target.closest("button"); if (b) { const i = +b.dataset.i; st[key] = st[key] === i ? null : i; sync(); } });
one("toppers", "top"); one("candles", "can");
$("other").addEventListener("click", () => { st.other = !st.other; sync(); });
$("words").addEventListener("input", e => { st.text = e.target.value; sync(); });
$("rows").addEventListener("click", e => { const b = e.target.closest("[data-k]"); if (!b) return; const k = b.dataset.k, d = +b.dataset.d; if (d > 0 && st.dark + st.white >= PIECE_MAX) return; st[k] = Math.max(0, st[k] + d); sync(); });

$("qty").addEventListener("click", e => { const b = e.target.closest("button"); if (b) { st.qty = clamp(st.qty + +b.dataset.d, 1, 20); sync(); } });

/* ---------- позиция заказа: цена, описание, сообщение ---------- */
function snapshot() {
  const K = opened.kind, it = opened.it;
  if (K === "cake") return { kind: K, slug: it.c.slug, shape: st.sel, own: st.own, weight: st.weight, add: [...st.add].sort(), top: st.top, can: st.can, other: st.other };
  if (K === "set") return { kind: K, id: it.s.id, qty: st.qty };
  if (K === "piece") return { kind: K, dark: st.dark, white: st.white };
  return { kind: K, size: st.size, color: st.sel, text: st.text.trim(), fill: st.fill, other: st.other };
}
function line(o) {
  if (o.kind === "set") { const s = SETS.find(x => x.id === o.id), p = s.price - SET_PROMO, q = o.qty || 1;
    return { img: s.id, name: `Сет «${s.name}»`, price: p * q, old: SET_PROMO ? s.price * q : 0, off: PROMO, short: q > 1 ? `${q} × ${money(p)}` : s.items, desc: (q > 1 ? `${q} ${q < 5 ? "сета" : "сетов"}, в каждом ` : "") + s.items,
      msg: `🍓 Сет «${s.name}», клубника в шоколаде\n🎁 Внутри: ${s.items}\n🔢 Количество: ${q}\n💰 Цена: ${q > 1 ? `${q} × ` : ""}${money(p)}${SET_PROMO ? ` (акция −${money(SET_PROMO)}, обычная ${money(s.price)})` : ""}\n📷 Фото: ${s.photo || `${MENU_URL}img/strawberry/${s.id}.jpg`}\n` }; }
  if (o.kind === "piece") { const n = o.dark + o.white, p = PIECES.reduce((a, x) => a + x.price * o[x.key], 0), parts = PIECES.filter(x => o[x.key]).map(x => `${x.name.toLowerCase()} ${o[x.key]} шт`);
    return { img: "pieces", name: "Клубника поштучно", price: p, old: 0, short: `${n} шт`, desc: `${n} шт: ${parts.join(", ")}`,
      msg: `🍓 Клубника в шоколаде поштучно\n` + PIECES.filter(x => o[x.key]).map(x => `${x.key === "dark" ? "🍫" : "🤍"} ${x.name}: ${o[x.key]} шт × ${money(x.price)}\n`).join("") + `💰 Всего ${n} шт, ${money(p)}\n` }; }
  if (o.kind === "bento") { const b = BENTO[o.size], c = COLORS[o.color], fill = o.fill >= 0 ? FILLINGS[o.fill].toLowerCase() : "";
    return { img: `${b.key}-${c.key}`, name: b.name, price: b.price, old: 0, short: `${b.grams}, ${c.msg}`, desc: [b.grams, `цвет ${c.msg}`, o.text && `надпись «${o.text}»`, fill && `начинка ${fill}`, o.other && "свой рисунок"].filter(Boolean).join(", "),
      msg: `🍰 ${b.name}, ${b.grams}: ${money(b.price)}\n🎨 Цвет крема: ${c.msg}\n` + (o.text ? `✍️ Надпись: «${o.text}»\n` : "") + `🍯 Начинка: ${fill || "обсудим"}\n` + (o.other ? `✨ Свой рисунок: обсудим\n` : "") + `🎁 В комплекте: ${b.kit}\n` }; }
  const c = CAKES.find(x => x.slug === o.slug), cake = priceAt(c, o.weight), extra = o.add.reduce((a, k) => a + ADDONS[k].price, 0), old = oldCake(cake), key = SHAPES[o.shape].key;
  const form = o.own ? "своя форма" : SHAPES[o.shape].name.toLowerCase(), photo = MENU_URL + (key === c.shape ? `img/${c.slug}.jpg` : `img/shapes/${c.slug}-${key}.jpg`);
  return { img: `${c.slug}-${key}`, name: c.name, price: cake + extra, old: old ? old + extra : 0, off: CAKE_OFF, short: `${kg(o.weight)}, ${form}${extra ? `, добавки ${money(extra)}` : ""}`,
    desc: [kg(o.weight), form, ...o.add.map(k => ADDONS[k].name.toLowerCase()), o.top !== null && `надпись «${TOPPERS[o.top].name}»`, o.can !== null && `свечи ${CANDLES[o.can].msg}`, o.other && "другой декор"].filter(Boolean).join(", "),
    msg: `🎂 Торт «${c.name}»\n🍰 Начинка: ${c.filling.toLowerCase()}\n⚖️ Вес: ${kg(o.weight)}, ${money(cake)}${old ? ` (со скидкой 20%, обычная ${money(old)})` : ""}\n🔷 Форма: ${o.own ? "своя, опишу в чате" : SHAPES[o.shape].msg}\n` +
      (o.add.length ? `➕ Добавки: ${o.add.map(k => `${ADDONS[k].name.toLowerCase()} ${ADDONS[k].amount} (+${money(ADDONS[k].price)})`).join(", ")}\n` : "") + (o.top !== null ? `🎀 Надпись: «${TOPPERS[o.top].name}» (бесплатно)\n` : "") +
      (o.can !== null ? `🕯️ Свечи: ${CANDLES[o.can].msg} (бесплатно)\n` : "") + (o.other ? `✨ Другой декор: обсудим\n` : "") + (o.own ? "" : `📷 Фото: ${photo}\n`) };
}

function sync() { panel(); renderDeco(); }
function panel() {
  const K = opened.kind, chip = $$("#shapes [data-i]"), press = (id, f) => $(id).querySelectorAll("button").forEach((b, i) => b.setAttribute("aria-pressed", f(i)));
  chip.forEach((b, i) => b.setAttribute("aria-pressed", i === st.sel && !st.own)); if ($("own")) $("own").setAttribute("aria-pressed", st.own);
  $("other").setAttribute("aria-pressed", st.other);
  if (K === "cake") { segSet("weights", weightsOf(opened.it.c).indexOf(st.weight)); press("addons", i => st.add.has(i)); press("toppers", i => i === st.top); press("candles", i => i === st.can); }
  if (K === "bento") { segSet("sizes", st.size); segSet("fills", st.fill); }
  if (K === "set") { const b = $("qty").querySelectorAll("button"); $("qty").querySelector("output").textContent = st.qty; b[0].disabled = st.qty < 2; b[1].disabled = st.qty > 19; }
  if (K === "piece") { const n = st.dark + st.white; $$("#rows .row").forEach((r, i) => { const k = PIECES[i].key, b = r.querySelectorAll("button"); r.querySelector("output").textContent = st[k]; b[0].disabled = !st[k]; b[1].disabled = n >= PIECE_MAX; }); }
  const l = line(snapshot()); count($("sum"), l.price); $("sum-old").textContent = l.old ? money(l.old) : ""; $("sum-note").textContent = l.price ? l.short : "Нажмите плюс у белого или тёмного";
  addBtn.disabled = !l.price; resetAdd();
}
function count(el, to) {      // цифры докручиваются до новой суммы
  const from = el.val || to, t0 = performance.now(); el.val = to; cancelAnimationFrame(el.raf);
  if (calm || from === to) { el.textContent = money(to); return; }
  const f = now => { const t = Math.min(1, (now - t0) / 420), e = 1 - Math.pow(1 - t, 3); el.textContent = money(Math.round(mix(from, to, e) / 10) * 10); if (t < 1) el.raf = requestAnimationFrame(f); else el.textContent = money(to); };
  el.raf = requestAnimationFrame(f);
}

/* ---------- ягоды, свечи, надпись, карточка топпера ---------- */
const box = document.createElement("div"); box.className = "deco"; stage.append(box);
const BITS = {        // [x, y, размер, поворот] в долях размера торта
  strawberry: [[-.61,.27,.135,-24],[-.50,.375,.15,14],[-.70,.40,.125,-62]],
  blueberry:  [[.30,.465,.07,0],[.39,.42,.078,30],[.22,.50,.066,-20],[.35,.505,.074,50],[.46,.475,.066,10]],
  chocolate:  [[.60,.32,.17,-6],[.70,.43,.135,24]],
  raspberry:  [[-.36,.455,.086,-14],[-.25,.50,.09,18],[-.44,.515,.078,40],[-.14,.515,.08,-30]],
  bag:        [[-.60,.22,.30,-3]],
  cardb:      [[.50,.38,.17,6]],
  goldcandles:[[.66,.40,.085,10]],
};
const KIT = [["bag", "cardb", "goldcandles"], ["goldcandles"]];      // что кладём рядом с бенто
/* где на торте стоят свечи: [центр x, y, разброс, наклон ряда] в долях вырезанного торта */
const CANDLE_AT = { round: [.56,.30,.36], square: [.56,.32,.32], rect: [.56,.34,.36], heart: [.56,.32,.34] };
const CANDLE_SPOT = {
  "kara-inzhu":           { round: [.56,.17,.5], square: [.55,.16,.46,.12], rect: [.56,.19,.46,.14], heart: [.5,.15,.6] },
  "gender-party":         { round: [.5,.16,.44], square: [.5,.13,.44], rect: [.5,.16,.5], heart: [.5,.14,.6] },
  "mars":                 { round: [.80,.47,.22,.04], square: [.82,.50,.2,.04], rect: [.84,.47,.18,.04], heart: [.82,.46,.2,.04] },
  "klubnika-v-shokolade": { round: [.56,.25,.38], square: [.56,.25,.38], rect: [.55,.26,.4], heart: [.5,.26,.44] },
  "blueberry-banana":     { round: [.56,.17,.42], square: [.66,.19,.3,.22], rect: [.64,.2,.44,.28], heart: [.5,.2,.5] },
  "plombir-zhidekter":    { round: [.77,.38,.24,.06], square: [.78,.38,.22], rect: [.82,.38,.2], heart: [.80,.40,.22,.05] },
  "sutti-kyz":            { round: [.80,.40,.18,.1], square: [.79,.34,.16,.08], rect: [.31,.30,.26,.1], heart: [.80,.38,.18,.08] },
  "nazik-khanshaiym":     { round: [.30,.50,.24,.1], square: [.32,.50,.2,.1], rect: [.34,.52,.24,.1], heart: [.31,.48,.2,.1] },
  "zhidek-alemi":         { round: [.76,.44,.16], square: [.77,.42,.15], rect: [.74,.44,.16], heart: [.77,.38,.15] },
};
/* куда ложится надпись на бенто: центр, ширина, высота в точках картинки, поворот */
const ICING = [{ x: 268, y: 400, w: 150, h: 96, r: -8 }, { x: 366, y: 252, w: 520, h: 190, r: -30 }];
const live = { bits: new Map(), card: null, can: null, text: "" };
const drop = e => { if (calm) return e.remove(); e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: "forwards" }).onfinish = () => e.remove(); };
const all = () => [...variants, cakes[opened.i]];
const front = v => (v.idx ?? opened.home) === st.sel;      // огоньки шевелятся только у переднего торта
function strip() {      // убрать весь декор
  live.bits.forEach(a => a.forEach(drop)); live.bits.clear(); if (live.card) drop(live.card); live.card = null; live.can = null; live.text = ""; berries.forEach(drop); berries = [];
  $$(".candle,.icing").forEach(e => e.remove());
}
function renderDeco() {
  const K = opened.kind, want = K === "cake" ? [...st.add].map(k => ADDONS[k].key) : K === "bento" ? KIT[st.size] : [];
  want.forEach(key => { if (live.bits.has(key)) return; live.bits.set(key, BITS[key].map(([x, y, w, r], i) => {
    const e = document.createElement("div"); e.className = "bit"; e.at = [x, y, w]; const g = new Image(); g.src = `img/bits/${key}.webp`; g.onload = () => { decoDirty = true; wake(); }; g.style.transform = `rotate(${r}deg)`; e.append(g); box.append(e); fall(g, r, i * 60 + (K === "bento" ? 240 : 0)); return e; })); });
  live.bits.forEach((a, key) => { if (!want.includes(key)) { live.bits.delete(key); a.forEach(drop); } });
  const t = K === "cake" ? st.top : null; if ((live.card ? live.card.k : null) !== t) { if (live.card) { drop(live.card); live.card = null; }
    if (t !== null) { const e = document.createElement("div"); e.className = "card"; e.k = t; e.innerHTML = `<img src="img/decor/${TOPPERS[t].photo}.jpg" alt="">`; box.append(e); live.card = e; if (!calm) e.animate([{ opacity: 0, marginTop: "40px" }, { opacity: 1, marginTop: 0 }], { duration: 380, easing: "cubic-bezier(.2,.8,.2,1)" }); } }
  if (K === "cake" && live.can !== st.can) { live.can = st.can; $$(".candle").forEach(e => e.remove()); if (st.can !== null) all().forEach(candles); }
  if (K === "bento") { const key = st.size + "|" + st.text.trim(); if (live.text !== key) { live.text = key; $$(".icing").forEach(e => e.remove()); if (st.text.trim()) all().forEach(icing); } }
  if (K === "piece") pile();
  if (K !== "set") all().forEach(v => v.el.classList.toggle("front", front(v)));
  decoDirty = true; wake();
}
function fall(g, r, delay) {
  if (!calm) g.animate([{ transform: `translateY(-${VH * .6}px) rotate(${r - 200}deg)`, easing: "cubic-bezier(.5,0,.9,.6)" }, { transform: `translateY(0) rotate(${r - 20}deg)`, offset: .55, easing: "cubic-bezier(.1,.6,.4,1)" }, { transform: `translateY(-26px) rotate(${r - 8}deg)`, offset: .74, easing: "cubic-bezier(.6,0,.9,.6)" }, { transform: `translateY(0) rotate(${r}deg)` }], { duration: 720, delay, fill: "backwards" });
}
function candles(v) {
  const c = opened.it.c, key = v.file.slice(c.slug.length + 1), at = (CANDLE_SPOT[c.slug] || {})[key] || CANDLE_AT[key], set = CANDLES[st.can].set, n = 5, H = .30 / v.n, W = H * .062;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1) - .5, e = document.createElement("div"); e.className = "candle"; const x = PAD.L + v.w * (at[0] + t * at[2]), y = PAD.T + v.h * (at[1] + (at[3] || 0) * t - .05 * (1 - 4 * t * t));
    e.style.cssText = `left:${x - W / 2}px;top:${y - H}px;width:${W}px;height:${H}px;transform:rotate(${t * 7}deg)`; e.innerHTML = `<img src="img/bits/${set[i % set.length]}.webp" alt="">`; v.over().append(e);
    if (!calm && front(v)) e.animate([{ opacity: 0, translate: `0 ${-H * .7}px` }, { opacity: 1, translate: "0 0" }], { duration: 420, delay: i * 50, easing: "cubic-bezier(.3,1.3,.5,1)", fill: "backwards" });
  }
}
/* надпись кремом: подбираем переносы так, чтобы буквы были как можно крупнее */
const pen = document.createElement("canvas").getContext("2d");
function icing(v) {
  const A = ICING[st.size], words = st.text.trim().split(/\s+/); pen.font = "100px Pacifico"; let best = { s: 0 };
  for (let n = 1; n <= Math.min(3, words.length); n++) {
    const cuts = n === 1 ? [[]] : n === 2 ? words.slice(1).map((_, i) => [i + 1]) : words.flatMap((_, i) => words.map((_, j) => [i + 1, j + 1])).filter(([a, b]) => a < b && b < words.length);
    for (const c of cuts) { const ls = [0, ...c].map((a, i) => words.slice(a, c[i] ?? words.length).join(" ")), w = Math.max(...ls.map(l => pen.measureText(l).width)), s = Math.min(A.w / w * 100, A.h / (n * 1.2)); if (s > best.s) best = { s, ls }; }
  }
  const e = document.createElement("div"); e.className = "icing"; e.style.cssText = `left:${PAD.L + A.x}px;top:${PAD.T + A.y}px;font-size:${Math.min(best.s, st.size ? 92 : 40).toFixed(1)}px;transform:translate(-50%,-50%) scaleY(.8) rotate(${A.r}deg)`;
  e.innerHTML = best.ls.map(esc).join("<br>"); v.over().append(e);
}
/* ягоды поштучно: раскладываются рядами, размер подстраивается под количество */
let berries = [];
function pile() {
  const n = st.dark + st.white, order = [];
  for (let k = 0; k < n; k++) order.push(Math.floor((k + 1) * st.dark / n) > Math.floor(k * st.dark / n) ? "dark" : "white");
  const W = phone ? VW * .86 : L.rx * 2.1, H = phone ? L.h - 110 : VH * .66, cap = L.S * .52; let best = { s: 0 };
  for (let c = 1; c <= n; c++) { const r = Math.ceil(n / c), s = Math.min(cap, W / ((c - 1) * .84 + 1.3), H / ((r - 1) * .74 + 1.2)); if (s > best.s + .01) best = { s, c, r }; }
  const pool = { dark: berries.filter(b => b.k === "dark"), white: berries.filter(b => b.k === "white") }, next = []; let fresh = 0;
  order.forEach((k, i) => {
    let e = pool[k].shift(); const isNew = !e;
    if (isNew) { e = document.createElement("div"); e.className = "bit berry"; e.k = k; const g = new Image(); g.src = `img/bits/${k}.webp`; e.append(g); box.append(e); const r = (Math.random() - .5) * 30, m = Math.random() < .5 ? -1 : 1; g.style.transform = `scaleX(${m}) rotate(${r}deg)`; if (!calm) g.animate([{ translate: `0 ${-VH * .6}px` }, { translate: "0 0", offset: .6, easing: "ease-out" }, { translate: "0 -18px", offset: .78, easing: "ease-in" }, { translate: "0 0" }], { duration: 620, delay: Math.min(fresh++ * 35, 700), easing: "ease-in", fill: "backwards" }); }
    const row = Math.floor(i / best.c), col = i % best.c, len = Math.min(best.c, n - row * best.c), s = best.s;
    e.q = { x: L.cx + (col - (len - 1) / 2) * s * .84 + (row % 2 ? s * .16 : -s * .16) * (best.r > 1 ? 1 : 0), y: (phone ? 64 + H / 2 : L.cy) + (row - (best.r - 1) / 2) * s * .74, s, z: row * 10 + col % 10 }; next.push(e);
  });
  [...pool.dark, ...pool.white].forEach(drop); berries = next;
  berries.forEach(e => { const q = e.q, w = q.s * (e.k === "dark" ? .88 : .70); e.style.width = w + "px"; e.style.transform = `translate(${q.x - w / 2}px,${q.y - q.s / 2}px)`; e.style.zIndex = q.z; }); wake();
}
let boxO = -1, decoG = 0;
function deco(o) {
  const a = Math.round(clamp(o * 2 - 1, 0, 1) * 50) / 50; if (a !== boxO) box.style.opacity = boxO = a;
  const g = size.v; if (!decoDirty && Math.abs(g - decoG) < .0005) return; decoDirty = false; decoG = g; if (!live.bits.size && !live.card) return;
  const S = L.S * 1.06, X = L.cx, Y = L.cy;
  live.bits.forEach(b => b.forEach(e => { const [x, y, w] = e.at, i = e.firstChild, ar = i.naturalWidth ? i.naturalHeight / i.naturalWidth : 1, W = w * S; if (e.W !== W) { e.W = W; e.style.width = W + "px"; e.style.zIndex = Math.round(y * 100); }
    e.style.transform = `translate(${(X + x * S * mix(.9, 1, g) - W / 2).toFixed(1)}px,${(Y + y * S * mix(.78, 1, g) - W * Math.max(ar, 1) / 2).toFixed(1)}px)`; }));
  if (live.card) live.card.style.transform = phone ? `translate(${VW - 108}px,${Y - L.up * .98}px) rotate(5deg)` : `translate(${X + S * .56}px,${Y - L.up * 1.02}px) rotate(5deg)`;
}

/* ---------- заказ ---------- */
function load() { try { return (JSON.parse(localStorage.getItem("hafiza-order")) || []).map(o => ({ kind: "cake", ...o })); } catch { return []; } }
function save() { try { localStorage.setItem("hafiza-order", JSON.stringify(order)); } catch {} $("order-count").textContent = order.length; }
const addBtn = $("add"); let addT = 0;
function resetAdd() { clearTimeout(addT); addBtn.className = "btn add"; addBtn.firstChild.textContent = "Добавить в заказ"; }
addBtn.addEventListener("click", () => {
  if (addBtn.classList.contains("load")) return;
  if (addBtn.classList.contains("done")) return showOrder();
  addBtn.classList.add("load"); const item = snapshot();
  addT = setTimeout(() => {
    order.push(item); fly(); addBtn.classList.remove("load"); addBtn.classList.add("done"); addBtn.firstChild.textContent = "Открыть заказ";
    setTimeout(() => { save(); const b = $("order-open"); b.classList.remove("bump"); void b.offsetWidth; b.classList.add("bump"); }, calm ? 0 : 620);
  }, calm ? 0 : 420);
});
function fly() {        // копия улетает в «Заказ»
  if (calm) return; const K = opened.kind, v = K === "set" ? cakes[st.sel] : K === "piece" ? null : st.sel === opened.home ? cakes[opened.i] : variants.find(v => v.idx === st.sel);
  const r = v ? v.img.getBoundingClientRect() : { left: L.cx - L.S * .4, top: L.cy - L.S * .4, width: L.S * .8, height: L.S * .7 }, b = $("order-count").getBoundingClientRect(), g = new Image();
  g.src = v ? v.img.src : "img/cakes/pieces.webp"; g.className = "ghost"; g.style.width = r.width + "px"; document.body.append(g);
  const x1 = b.left + b.width / 2 - r.width / 2, y1 = b.top + b.height / 2 - r.height / 2;
  g.animate([{ transform: `translate(${r.left}px,${r.top}px) scale(1)`, opacity: .95 }, { transform: `translate(${mix(r.left, x1, .45)}px,${mix(r.top, y1, .95)}px) scale(.42)`, opacity: .95, offset: .6 }, { transform: `translate(${x1}px,${y1}px) scale(.04)`, opacity: .6 }], { duration: 760, easing: "cubic-bezier(.5,0,.3,1)" }).onfinish = () => g.remove();
}
function showOrder() { renderOrder(); if (!$("order").open) $("order").showModal(); }
function renderOrder() {
  const ls = order.map(line), sum = ls.reduce((a, l) => a + l.price, 0), old = ls.reduce((a, l) => a + (l.old || l.price), 0);
  $("o-list").innerHTML = ls.map((l, i) => `<li><img src="${thumb(l.img)}" alt=""><b>${esc(l.name)}</b><span class="price"><b>${money(l.price)}</b>${l.old ? `<s>${money(l.old)}</s>` : ""}</span><p>${esc(l.desc)}${l.old ? ` <em class="off">${l.off}</em>` : ""}</p><button class="del" type="button" data-i="${i}">Убрать</button></li>`).join("");
  $("o-empty").hidden = order.length > 0; $("o-foot").hidden = !order.length; $("o-sum").textContent = money(sum); $("o-old").textContent = old > sum ? money(old) : "";
  const body = ls.map((l, i) => (ls.length > 1 ? `${i + 1}. ` : "") + l.msg).join("\n");
  $("o-send").href = "https://api.whatsapp.com/send?phone=" + WHATSAPP + "&text=" + encodeURIComponent(`Здравствуйте! Хочу сделать заказ.\n\n${body}\n💰 Итого: ≈ ${money(sum)}${old > sum ? ` (без скидок было бы ${money(old)})` : ""}`);
}
$("order-open").addEventListener("click", showOrder);
$("order-close").addEventListener("click", () => $("order").close());
$("order").addEventListener("click", e => { if (e.target === $("order")) $("order").close(); const b = e.target.closest(".del"); if (b) { order.splice(+b.dataset.i, 1); save(); renderOrder(); } });

/* ---------- старт ---------- */
addEventListener("resize", layout);
save(); layout(); document.fonts.ready.then(measure);
const hash = decodeURIComponent(location.hash.slice(1)), hit = find(hash);
if (hit) { showSection(hit[0], hit[1], true); history.replaceState({ sec }, "", sec === "cakes" ? location.pathname : "#" + sec); openItem(hit[1]); }
else { showSection(SECTIONS[hash] ? hash : "cakes", undefined, true); history.replaceState({ sec }, "", location.href); }
})();
