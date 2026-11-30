import { MemoRow } from '../components/Row';
import TableHeader from '../components/TableHeader';
import { filterAndSort } from '../utils/query';

// V1: chỉ thêm React.memo cho Row.
// Cố ý GIỮ inline function cho onSelect (giống V0)
// để quan sát xem memo có thật sự phát huy tác dụng không.
export default function ListV1({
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
          <MemoRow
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
