export const sections = [
  { id: 'overview', label: 'Обзор', title: 'Обзор склада' },
  { id: 'stock', label: 'Склад', description: 'Здесь появятся остатки продуктов и карточки партий.' },
  { id: 'deliveries', label: 'Поставки', description: 'Здесь можно будет зарегистрировать поставку продукта.' },
  { id: 'writeoffs', label: 'Списания', description: 'Здесь можно будет списать остаток партии с указанием причины.' },
  { id: 'dishes', label: 'Блюда', description: 'Здесь появятся блюда и рецептуры кафе.' },
  { id: 'history', label: 'История', description: 'Здесь появится история поставок, списаний и приготовлений.' }
];

export function currentSectionId() {
  const hash = window.location.hash;
  return !hash || hash === '#/' ? 'overview' : hash.replace(/^#\//, '');
}
