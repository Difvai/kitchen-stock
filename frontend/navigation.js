export const sections = [
  { id: 'overview', label: 'Обзор', title: 'Обзор склада' },
  { id: 'stock', label: 'Склад' },
  { id: 'deliveries', label: 'Поставки' },
  { id: 'writeoffs', label: 'Списания', title: 'Ручное списание' },
  { id: 'dishes', label: 'Блюда', description: 'Здесь появятся блюда и рецептуры кафе.' },
  { id: 'history', label: 'История', description: 'Здесь появится история поставок, списаний и приготовлений.' }
];

const productFormQuery = 'form=product';
export const newProductHash = '#/deliveries?' + productFormQuery;

export function currentRoute() {
  const hash = window.location.hash;
  const [path, query = ''] = hash.replace(/^#\//, '').split('?', 2);
  if (path === 'stock/new') return { pageId: 'deliveries', query: productFormQuery, hash };
  return { pageId: path || 'overview', query, hash };
}
