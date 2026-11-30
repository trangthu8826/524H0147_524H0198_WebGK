import Row from '../components/Row';
import TableHeader from '../components/TableHeader';
import { filterAndSort } from '../utils/query';

// V0: không tối ưu gì cả.
// - lọc/sắp xếp chạy lại mỗi lần component render
// - Row không bọc memo
// - onSelect là inline function, tạo mới mỗi lần render
export default function ListV0({
  orders, query, category, status, sortKey, sortDir, onSort,
  selectedId, setSelectedId,
}) {
  const rows = filterAndSort(orders, { query, category, status, sortKey, sortDir });

  return (
    <>
      <p className="summary">
        {rows.length.toLocaleString()} of {orders.length.toLocaleString()} orders
      </p>
      <div className="table">
        <TableHeader sortKey={sortKey} sortDir={sortDir} onSort={onSort} />
        {rows.map(order => (
          <Row
            key={order.id}
            order={order}
            selected={order.id === selectedId}
            onSelect={id => setSelectedId(id)}
          />
        ))}
      </div>
    </>
  );
}
