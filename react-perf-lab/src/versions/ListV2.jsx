import { useCallback, useMemo } from 'react';
import { MemoRow } from '../components/Row';
import TableHeader from '../components/TableHeader';
import { filterAndSort } from '../utils/query';

// V2: V1 + useMemo cho danh sách đã lọc/sắp xếp + useCallback cho onSelect.
export default function ListV2({
  orders, query, category, status, sortKey, sortDir, onSort,
  selectedId, setSelectedId,
}) {
  const rows = useMemo(
    () => filterAndSort(orders, { query, category, status, sortKey, sortDir }),
    [orders, query, category, status, sortKey, sortDir]
  );

  // setSelectedId (từ useState) luôn ổn định, nên handleSelect giữ nguyên tham chiếu
  const handleSelect = useCallback(id => setSelectedId(id), [setSelectedId]);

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
            onSelect={handleSelect}
          />
        ))}
      </div>
    </>
  );
}
