/* Данные меню. Цены, тексты и состав взяты из hafiza-menu. Менять здесь. */
const WHATSAPP = "77066429903";
const MENU_URL = "https://nurmax04.github.io/hafiza-menu/";

/* ---------- СКИДКИ ----------
   Торты: на карточке стоит «−20%», зачёркнутая цена = текущая × CAKE_OLD.
   Сеты клубники: из обычной цены вычитается SET_PROMO тенге.
   Чтобы убрать скидку: CAKE_OFF = "" или SET_PROMO = 0. */
const CAKE_OFF = "−20%", CAKE_OLD = 1.2;
const SET_PROMO = 1000;

/* prices: цена за 1, 2, 3, 4, 5 кг. shape: форма на фото. tint: цвет фона. */
const CAKES = [
  { slug: "kara-inzhu", name: "Қара інжу", weight: 1.5, filling: "Бисквит", shape: "round", tint: "#cdc7bd", prices: [8040,12880,18170,24360,29200],
    text: "Мягкий бисквит в белом креме. По краю золотые хлопья, сверху топпер с надписью и белые жемчужинки, вокруг чёрная атласная лента с бантом." },
  { slug: "kulpynai-sebeti", name: "Құлпынай себеті", weight: 1.5, filling: "Молочная девочка", shape: "round", tint: "#f0b9b4", prices: [8720,14340,20410,27180,34200],
    text: "Коржи «Молочная девочка» на сгущённом молоке с лёгким сливочным кремом. Сверху венок из свежей клубники, белый крем и жемчужинки." },
  { slug: "gender-party", name: "Гендер пати", weight: 2, filling: "Пломбир", shape: "round", tint: "#b3d4e4", prices: [7620,12040,18460,22080,27400],
    text: "Надпись boy or girl на розово-голубом фоне, по бокам цветы из крема. Внутри мягкий бисквит с кремом-пломбиром." },
  { slug: "mars", name: "Марс", weight: 2, filling: "Пломбир", shape: "round", tint: "#b4bec6", prices: [8540,13380,18820,24360,29200],
    text: "Мягкий бисквит с кремом-пломбиром. Сверху серые сферы-планеты и золотой топпер Happy Birthday, по низу золотые хлопья." },
  { slug: "klubnika-v-shokolade", name: "Клубника в шоколаде", weight: 2, filling: "Пломбир", shape: "round", tint: "#d9ad92", prices: [9840,15780,20320,27960,32500],
    text: "Бисквит с кремом-пломбиром и свежей клубникой. Сверху ягоды, кусочки шоколада, шоколадные подтёки и розочки из крема." },
  { slug: "blueberry-banana", name: "Blueberry Banana", weight: 2, filling: "Бисквит", shape: "round", tint: "#aeb7de", prices: [10840,16280,21720,31760,38600],
    text: "Воздушный бисквит со вкусом банана и черники, в меру сладкий. Сверху венок из свежей голубики и золотой топпер, по бокам лепестки из крема." },
  { slug: "plombir-zhidekter", name: "Пломбир торт жидектермен", weight: 3, filling: "Пломбир", shape: "round", tint: "#c7b7c9", prices: [9240,14080,18920,23760,30400],
    text: "Мягкий бисквит со сливочным кремом-пломбиром. Сверху свежие ягоды, шоколадные сферы и золотые акценты." },
  { slug: "sutti-kyz", name: "Сүтті қыз", weight: 5, filling: "Молочная девочка", shape: "rect", tint: "#ecd093", prices: [8620,13040,17460,21880,27200],
    text: "Тонкие коржи на сгущёнке и сливочный крем. Белый верх, бордюр из крема и золотой топпер. Хватит на большую компанию." },
  { slug: "nazik-khanshaiym", name: "Нәзік ханшайым", weight: 5, filling: "Молочная девочка", shape: "rect", tint: "#e6b3cd", prices: [8620,13740,17860,23680,29000],
    text: "Тонкие коржи и лёгкий сливочный крем. Розовые орхидеи, имя золотом и бордюр из крема. Часто берут на юбилей или день рождения." },
  { slug: "zhidek-alemi", name: "Жидек әлемі", weight: 5, filling: "Молочная девочка", shape: "rect", tint: "#b9d1ac", prices: [9220,14840,20400,27780,34800],
    text: "Коржи на сгущённом молоке и сливочный крем. По краю свежая клубника и голубика, по бокам бордюр из крема." },
];

const SHAPES = [
  { key: "round",  name: "Круглый",       msg: "круглая" },
  { key: "square", name: "Квадратный",    msg: "квадратная" },
  { key: "rect",   name: "Прямоугольный", msg: "прямоугольная" },
  { key: "heart",  name: "Сердце",        msg: "сердце" },
];

const ADDONS = [
  { key: "strawberry", name: "Клубника", amount: "150 г", price: 1500 },
  { key: "blueberry",  name: "Голубика", amount: "50 г",  price: 1000 },
  { key: "chocolate",  name: "Шоколад",  amount: "100 г", price: 800 },
  { key: "raspberry",  name: "Малина",   amount: "130 г", price: 1500 },
];

const TOPPERS = [
  { name: "Туған күніңізбен",            photo: "tugan-kun" },
  { name: "Сүйікті анашыма",             photo: "anashyma" },
  { name: "Туылған күніңізбен, әкешім",  photo: "akeshim" },
  { name: "Жаңа жылыңызбен!",            photo: "zhana-zhyl" },
];

const CANDLES = [
  { name: "Бордовые",     msg: "бордовые",     photo: "svechi-bordo",   set: ["c-bordo"] },
  { name: "Разноцветные", msg: "разноцветные", photo: "svechi-mix",     set: ["c-mix0","c-mix1","c-mix2","c-mix3","c-mix4"] },
  { name: "Розовые",      msg: "розовые",      photo: "svechi-rozovye", set: ["c-rozovye"] },
  { name: "Синие",        msg: "синие",        photo: "svechi-sinie",   set: ["c-sinie"] },
];

/* ---------- КЛУБНИКА В ШОКОЛАДЕ ---------- price: обычная цена, до акции */
const SETS = [
  { id: "set-kinder",    name: "Киндер",    price: 4690,  count: "6 шт",  items: "6 шт клубники",                          tint: "#b7cdb2" },
  { id: "set-mix-mini",  name: "Mix mini",  price: 6600,  count: "9 шт",  items: "9 шт клубники",                          tint: "#f0d2a0" },
  { id: "set-lyubov",    name: "Любовь",    price: 8490,  count: "12 шт", items: "12 шт клубники",                         tint: "#c9c2e2",
    photo: "https://nurmax04.github.io/hafiza-cakes/img/photo/set-lyubov.jpg" },
  { id: "set-romantika", name: "Романтика", price: 8990,  count: "14 шт", items: "10 шт клубники и 4 шт банана в шоколаде", tint: "#e6b3a0" },
  { id: "set-mega",      name: "Мега",      price: 12900, count: "20 шт", items: "20 шт клубники",                         tint: "#a9c6d2" },
];
const SET_TEXT = "Клубника в белом и тёмном шоколаде пополам, в подарочной упаковке. Фото показывает пример оформления, детали подтвердим в WhatsApp.";
const PIECES = [
  { key: "dark",  name: "Тёмный шоколад", price: 450 },
  { key: "white", name: "Белый шоколад",  price: 460 },
];
const PIECE_MAX = 60, PIECE_TINT = "#dcae95";
const PIECE_TEXT = "Сколько нужно, столько и положим. Нажимайте плюс и минус, ягоды появятся на столе.";

/* ---------- БЕНТО ---------- */
const BENTO = [
  { key: "bento",    name: "Классический бенто", grams: "450 г", price: 3500, kit: "пакет, свечи и открытка",
    text: "Маленький торт в коробочке для одного или двоих. Цвет, рисунок, надпись и начинку выбираете вы." },
  { key: "bentobig", name: "Большой бенто",      grams: "700 г", price: 4500, kit: "свечи и упаковка",
    text: "Тот же бенто, только больше, чтобы хватило на компанию. Цвет, рисунок, надпись и начинку выбираете вы." },
];
const COLORS = [
  { key: "cream", name: "Сливочный", msg: "сливочный" },
  { key: "pink",  name: "Розовый",   msg: "розовый" },
  { key: "blue",  name: "Голубой",   msg: "голубой" },
  { key: "lilac", name: "Сиреневый", msg: "сиреневый" },
  { key: "green", name: "Фисташковый", msg: "фисташковый" },
];
const FILLINGS = ["Бисквит", "Пломбир", "Молочная девочка"];
/* что стоит на рулетке бенто: [размер, цвет, фон] */
const BENTO_SHOW = [[0,"pink","#b5d3c4"],[1,"cream","#e9b1ac"],[0,"blue","#f1d39c"],[1,"lilac","#d3dcae"],[0,"cream","#b9c3df"],[1,"green","#ecc0cf"]];

/* Размеры вырезанных картинок: [ширина файла, высота файла, ширина предмета, высота предмета].
   Поля вокруг предмета (под тень): слева 44, сверху 8. */
const PAD = { L: 44, T: 8 };
const META = {
  "kulpynai-sebeti-round": [855,828,767,742],
  "kulpynai-sebeti-square": [758,710,670,624],
  "kulpynai-sebeti-rect": [743,518,655,432],
  "kulpynai-sebeti-heart": [725,703,637,617],
  "mars-round": [891,882,803,796],
  "mars-square": [735,722,647,636],
  "mars-rect": [807,692,719,606],
  "mars-heart": [704,763,616,677],
  "klubnika-v-shokolade-round": [772,754,684,668],
  "klubnika-v-shokolade-square": [772,755,684,669],
  "klubnika-v-shokolade-rect": [814,601,726,515],
  "klubnika-v-shokolade-heart": [759,746,671,660],
  "gender-party-round": [895,760,807,674],
  "gender-party-square": [648,566,560,480],
  "gender-party-rect": [807,519,719,433],
  "gender-party-heart": [715,682,627,596],
  "blueberry-banana-round": [728,553,640,467],
  "blueberry-banana-square": [652,548,564,462],
  "blueberry-banana-rect": [747,560,659,474],
  "blueberry-banana-heart": [630,555,542,469],
  "sutti-kyz-round": [653,644,565,558],
  "sutti-kyz-square": [731,681,643,595],
  "sutti-kyz-rect": [889,716,801,630],
  "sutti-kyz-heart": [655,671,567,585],
  "plombir-zhidekter-round": [887,902,799,816],
  "plombir-zhidekter-square": [701,717,613,631],
  "plombir-zhidekter-rect": [803,623,715,537],
  "plombir-zhidekter-heart": [667,771,579,685],
  "zhidek-alemi-round": [734,733,646,647],
  "zhidek-alemi-square": [745,673,657,587],
  "zhidek-alemi-rect": [799,567,711,481],
  "zhidek-alemi-heart": [751,756,663,670],
  "nazik-khanshaiym-round": [644,674,556,588],
  "nazik-khanshaiym-square": [715,703,627,617],
  "nazik-khanshaiym-rect": [824,767,736,681],
  "nazik-khanshaiym-heart": [622,685,534,599],
  "kara-inzhu-round": [851,848,763,762],
  "kara-inzhu-square": [799,786,711,700],
  "kara-inzhu-rect": [815,668,727,582],
  "kara-inzhu-heart": [641,719,553,633],
  "pieces": [864,747,776,661],
  "bento-blue": [563,712,475,626],
  "bento-cream": [563,712,475,626],
  "bento-green": [563,712,475,626],
  "bento-lilac": [563,712,475,626],
  "bento-pink": [563,712,475,626],
  "bentobig-blue": [837,783,749,697],
  "bentobig-cream": [837,783,749,697],
  "bentobig-green": [837,783,749,697],
  "bentobig-lilac": [837,783,749,697],
  "bentobig-pink": [837,783,749,697],
  "set-kinder": [756,569,668,483],
  "set-lyubov": [908,918,820,832],
  "set-mega": [585,851,497,765],
  "set-mix-mini": [776,865,688,779],
  "set-romantika": [645,859,557,773],
};
