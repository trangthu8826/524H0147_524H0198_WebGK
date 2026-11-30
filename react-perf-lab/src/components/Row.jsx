import { memo } from 'react';

function Row({ order, selected, onSelect, style }) {
  const date = new Date(order.createdAt).toLocaleDateString('en-GB');
  const total = order.total.toLocaleString('en-US', {
    style: 'currency',
    currency: 'BRL',
  });

  return (
    <div
      className={`row${selected ? ' selected' : ''}`}
      style={style}
      onClick={() => onSelect(order.id)}
    >
      <span>{order.orderCode}</span>
      <span>{order.city}</span>
      <span>{order.state}</span>
      <span>{order.category}</span>
      <span className={`status status-${order.status}`}>{order.status}</span>
      <span>{order.payment}</span>
      <span>{order.items}</span>
      <span>{total}</span>
      <span>{date}</span>
    </div>
  );
}

export default Row;               // bản thường (V0)
export const MemoRow = memo(Row); // bản bọc React.memo (V1, V2)
