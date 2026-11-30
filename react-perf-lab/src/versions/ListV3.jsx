import { memo, useCallback, useMemo } from 'react';
import { FixedSizeList as List } from 'react-window';
import { MemoRow } from '../components/Row';
import TableHeader from '../components/TableHeader';
import { filterAndSort } from '../utils/query';

// Hàng ảo: react-window truyền index, style và data vào.
const VirtualRow = memo(function VirtualRow({ index, style, data }) {
  const order = data.rows[index];
  return (
    <MemoRow
      order={order}
      selected={order.id === data.selectedId}
      onSelect={data.onSelect}
      style={style}
    />
  );
});

// V3: V2 + virtualization (chỉ render các hàng đang nhìn thấy).
export default function ListV3({
  orders, query, category, status, sortKey, sortDir, onSort,
  selectedId, setSelectedId,
}) {
  const rows = useMemo(
    () => filterAndSort(orders, { query, category, status, sortKey, sortDir }),
    [orders, query, category, status, sortKey, sortDir]
  );

  const handleSelect = useCallback(id => setSelectedId(id), [setSelectedId]);

  const itemData = useMemo(
    () => ({ rows, selectedId, onSelect: handleSelect }),
    [rows, selectedId, handleSelect]
  );

  return (
    <>
      <p className="summary">
        {rows.length.toLocaleString()} of {orders.length.toLocaleString()} orders
      </p>
      <div className="table">
        <div style={{ minWidth: 1000 }}>
          <TableHeader sortKey={sortKey} sortDir={sortDir} onSort={onSort} />
          <List
            height={600}
            width="100%"
            itemCount={rows.length}
            itemSize={44}
            itemData={itemData}
          >
            {VirtualRow}
          </List>
        </div>
      </div>
    </>
  );
}
