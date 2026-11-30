const COLUMNS = [
  { key: 'orderCode', label: 'Order' },
  { key: 'city', label: 'City' },
  { key: 'state', label: 'State' },
  { key: 'category', label: 'Category' },
  { key: 'status', label: 'Status' },
  { key: 'payment', label: 'Payment' },
  { key: 'items', label: 'Items' },
  { key: 'total', label: 'Total' },
  { key: 'createdAt', label: 'Date' },
];

export default function TableHeader({ sortKey, sortDir, onSort }) {
  return (
    <div className="row header-row">
      {COLUMNS.map(c => (
        <button key={c.key} className="th" onClick={() => onSort(c.key)}>
          {c.label}
          {sortKey === c.key ? (sortDir === 'asc' ? ' ▲' : ' ▼') : ''}
        </button>
      ))}
    </div>
  );
}
