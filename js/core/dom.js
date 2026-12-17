/* Доступ к элементам страницы */
export const $ = id => document.getElementById(id);
export const $$ = selector => [...document.querySelectorAll(selector)];

/* элементы, которые нужны сразу нескольким файлам */
export const stage = $("stage");
export const tape = $("tape");
export const ticks = tape.firstElementChild;
