/* Мелкие функции, не привязанные к странице */
export const TAU = Math.PI * 2;
export const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const mod = (v, n) => ((v % n) + n) % n;
export const mix = (a, b, t) => a + (b - a) * t;
export const money = n => Math.round(n).toString().replace(/\B(?=(\d{3})+$)/g, "\u00a0") + "\u00a0₸";
export const kg = w => String(w).replace(".", ",") + "\u00a0кг";
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
