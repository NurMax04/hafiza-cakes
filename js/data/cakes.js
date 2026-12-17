/* Торты и всё, что к ним можно добавить. Цены, тексты и состав взяты из hafiza-menu. */
/* prices: цена за 1, 2, 3, 4, 5 кг. shape: форма на фото. tint: цвет фона. */
export const CAKES = [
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

export const SHAPES = [
  { key: "round",  name: "Круглый",       msg: "круглая" },
  { key: "square", name: "Квадратный",    msg: "квадратная" },
  { key: "rect",   name: "Прямоугольный", msg: "прямоугольная" },
  { key: "heart",  name: "Сердце",        msg: "сердце" },
];

export const ADDONS = [
  { key: "strawberry", name: "Клубника", amount: "150 г", price: 1500 },
  { key: "blueberry",  name: "Голубика", amount: "50 г",  price: 1000 },
  { key: "chocolate",  name: "Шоколад",  amount: "100 г", price: 800 },
  { key: "raspberry",  name: "Малина",   amount: "130 г", price: 1500 },
];

export const TOPPERS = [
  { name: "Туған күніңізбен",            photo: "tugan-kun" },
  { name: "Сүйікті анашыма",             photo: "anashyma" },
  { name: "Туылған күніңізбен, әкешім",  photo: "akeshim" },
  { name: "Жаңа жылыңызбен!",            photo: "zhana-zhyl" },
];

export const CANDLES = [
  { name: "Бордовые",     msg: "бордовые",     photo: "svechi-bordo",   set: ["c-bordo"] },
  { name: "Разноцветные", msg: "разноцветные", photo: "svechi-mix",     set: ["c-mix0","c-mix1","c-mix2","c-mix3","c-mix4"] },
  { name: "Розовые",      msg: "розовые",      photo: "svechi-rozovye", set: ["c-rozovye"] },
  { name: "Синие",        msg: "синие",        photo: "svechi-sinie",   set: ["c-sinie"] },
];
