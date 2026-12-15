// The demo snapshot and the database use different IDs for the same products.
function normalize(name) {
  return name.trim().toLowerCase().replaceAll('ё', 'е').replace(/\s+/g, ' ');
}

const photos = new Map([
  ['Томаты', 'tomatoes'],
  ['Огурцы', 'cucumbers'],
  ['Картофель', 'potatoes'],
  ['Свёкла', 'beetroot'],
  ['Капуста белокочанная', 'cabbage'],
  ['Морковь', 'carrots'],
  ['Лук репчатый', 'onion'],
  ['Чеснок', 'garlic'],
  ['Укроп', 'dill'],
  ['Петрушка', 'parsley'],
  ['Салат айсберг', 'lettuce'],
  ['Куриное филе', 'chicken'],
  ['Говядина', 'beef'],
  ['Бекон', 'bacon'],
  ['Филе лосося', 'salmon'],
  ['Шампиньоны', 'mushrooms'],
  ['Твёрдый сыр', 'cheese'],
  ['Сметана', 'sourCream'],
  ['Сливочное масло', 'butter'],
  ['Пшеничная мука', 'flour'],
  ['Паста', 'pasta'],
  ['Рис', 'rice'],
  ['Пшеничная крупа', 'wheatGroats'],
  ['Сахар', 'sugar'],
  ['Соль', 'salt'],
  ['Маринованные огурцы', 'pickles'],
  ['Томатная паста', 'tomatoPaste'],
  ['Лаваш', 'lavash'],
  ['Яйца', 'eggs'],
  ['Булочки для бургера', 'buns'],
  ['Молоко', 'milk'],
  ['Сливки', 'cream'],
  ['Подсолнечное масло', 'oil'],
  ['Чесночный соус', 'sauce'],
  ['Мясной бульон', 'broth'],
  ['Яблочный сок', 'juice'],
  ['Молоко цельное', 'milk'],
  ['Шпинат', 'spinach'],
  ['Сливки 20%', 'cream'],
  ['Базилик', 'basil'],
  ['Мука', 'flour'],
  ['Масло оливковое', 'oil'],
  ['Лук', 'onion'],
  ['Рис для проверки', 'rice']
].map(([name, key]) => [normalize(name), key]));

export function productPhotoKey(name) {
  return name ? photos.get(normalize(name)) : undefined;
}
