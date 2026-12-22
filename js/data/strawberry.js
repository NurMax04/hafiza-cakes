/* Клубника в шоколаде: боксы, букеты и поштучно. */
/* ---------- КЛУБНИКА В ШОКОЛАДЕ ---------- price: обычная цена, до акции */
export const SETS = [
  { id: "set-kinder",    name: "Киндер",    price: 4690,  count: "6 шт",  items: "6 шт клубники",                          tint: "#b7cdb2" },
  { id: "set-mix-mini",  name: "Mix mini",  price: 6600,  count: "9 шт",  items: "9 шт клубники",                          tint: "#f0d2a0" },
  { id: "set-lyubov",    name: "Любовь",    price: 8490,  count: "12 шт", items: "12 шт клубники",                         tint: "#c9c2e2",
    photo: "https://nurmax04.github.io/hafiza-cakes/img/photo/set-lyubov.jpg" },
  { id: "set-romantika", name: "Романтика", price: 8990,  count: "14 шт", items: "10 шт клубники и 4 шт банана в шоколаде", tint: "#e6b3a0" },
  { id: "set-mega",      name: "Мега",      price: 12900, count: "20 шт", items: "20 шт клубники",                         tint: "#a9c6d2" },
];
export const SET_TEXT = "Клубника в белом и тёмном шоколаде пополам, в подарочной упаковке. Фото показывает пример оформления, детали подтвердим в WhatsApp.";

/* ---------- БУКЕТЫ ---------- своя рулетка, цена как на афише, без акции.
   count: сколько клубники, из постов hafiza_sweet_studio. Остальные ягоды взяты с фото: в «M» ежевики нет. */
export const BOUQUETS = [
  { id: "buket-m",  name: "Букет M",  price: 21500, count: "17 шт", items: "17 шт клубники, малина и голубика",          tint: "#c4d3bd",
    photo: "https://nurmax04.github.io/hafiza-cakes/img/photo/buket-m.jpg" },
  { id: "buket-l",  name: "Букет L",  price: 26500, count: "21 шт", items: "21 шт клубники, малина, голубика и ежевика", tint: "#ecc7b6",
    photo: "https://nurmax04.github.io/hafiza-cakes/img/photo/buket-l.jpg" },
  { id: "buket-xl", name: "Букет XL", price: 31500, count: "37 шт", items: "37 шт клубники, малина, голубика и ежевика", tint: "#c5cfdd",
    photo: "https://nurmax04.github.io/hafiza-cakes/img/photo/buket-xl.jpg" },
];
export const BOUQUET_TEXT = "Клубника в белом, молочном и тёмном шоколаде вперемешку со свежими ягодами. Бордовая бумага, атласная лента и бирка «Хафиза». Фото показывает пример оформления, детали подтвердим в WhatsApp.";

export const PIECES = [
  { key: "dark",  name: "Тёмный шоколад", price: 450 },
  { key: "white", name: "Белый шоколад",  price: 460 },
];
export const PIECE_MAX = 60, PIECE_TINT = "#dcae95";
export const PIECE_TEXT = "Сколько нужно, столько и положим. Нажимайте плюс и минус, ягоды появятся на столе.";
