export function filterAndSort(orders, { query, category, status, sortKey, sortDir }) {
  const q = query.toLowerCase();

  const filtered = orders
    .filter(o => o.city.toLowerCase().includes(q))
    .filter(o => category === 'All' || o.category === category)
    .filter(o => status === 'All' || o.status === status);

  return [...filtered].sort((a, b) => {
    const x = a[sortKey];
    const y = b[sortKey];
    const cmp = x > y ? 1 : x < y ? -1 : 0;
    return sortDir === 'asc' ? cmp : -cmp;
  });
}
