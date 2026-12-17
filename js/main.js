/* Хафиза: рулетка тортов. Точка входа: подключает всё и запускает.
   Устройство:
   core/     общие мелочи: страница, цены, разделы, общее состояние
   data/     меню, цены, скидки, размеры картинок (менять здесь)
   engine/   пружины, раскладка, картинки на сцене, главный цикл, фон
   home/     первый экран: названия, разделы, «Крутить»
   detail/   открытая карточка: панель, переключатели, прокрутка
   decor/    ягоды, свечи и надпись на торте
   input/    перетаскивание, колесо, клавиши
   order/    корзина и сообщение в WhatsApp */
import { SECTIONS, find } from "./core/sections.js";
import { S } from "./core/state.js";
import { layout } from "./engine/layout.js";
import { measure, initHome } from "./home/names.js";
import { showSection, initTabs } from "./home/tabs.js";
import { initSpin } from "./home/spin.js";
import { openItem, initCard } from "./detail/card.js";
import { initControls } from "./detail/controls.js";
import { initScroll } from "./detail/scroll.js";
import { initGestures } from "./input/gestures.js";
import { initCart } from "./order/cart.js";
import { initSnow } from "./decor/snow.js";

S.items = SECTIONS.cakes;
S.N = S.items.length;

initHome();
initTabs();
initSpin();
initGestures();
initControls();
initScroll();
initCard();
initCart();
initSnow();

addEventListener("resize", layout);
layout();
document.fonts.ready.then(measure);

/* открыть то, что указано в адресе после # */
const hash = decodeURIComponent(location.hash.slice(1)), hit = find(hash);
if (hit) {
	showSection(hit[0], hit[1], true);
	history.replaceState({ sec: S.sec }, "", S.sec === "cakes" ? location.pathname : "#" + S.sec);
	openItem(hit[1]);
} else {
	showSection(SECTIONS[hash] ? hash : "cakes", undefined, true);
	history.replaceState({ sec: S.sec }, "", location.href);
}
