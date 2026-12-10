export const sections = [
  { id: 'overview', label: 'Обзор', title: 'Обзор склада' },
  { id: 'stock', label: 'Склад' },
  { id: 'deliveries', label: 'Поставки', title: 'Новая поставка' },
  { id: 'writeoffs', label: 'Списания', title: 'Ручное списание' },
  { id: 'dishes', label: 'Блюда', description: 'Здесь появятся блюда и рецептуры кафе.' },
  { id: 'history', label: 'История', description: 'Здесь появится история поставок, списаний и приготовлений.' }
];

export function currentRoute() {
  const [path, query = ''] = window.location.hash.replace(/^#\//, '').split('?', 2);
  return { pageId: path || 'overview', query };
}
