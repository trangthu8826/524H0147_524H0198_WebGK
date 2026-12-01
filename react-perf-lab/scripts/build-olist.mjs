import fs from 'node:fs';
import { parse } from 'csv-parse/sync';

const RAW = 'data-raw';
const read = f =>
  parse(fs.readFileSync(`${RAW}/${f}`, 'utf8'), { columns: true, skip_empty_lines: true, bom: true });
const round2 = n => Math.round(n * 100) / 100;

const orders = read('olist_orders_dataset.csv');
const customers = read('olist_customers_dataset.csv');
const items = read('olist_order_items_dataset.csv');
const payments = read('olist_order_payments_dataset.csv');
const products = read('olist_products_dataset.csv');
const translation = read('product_category_name_translation.csv');

const customerById = new Map(customers.map(c => [c.customer_id, c]));
const catEn = new Map(translation.map(t => [t.product_category_name, t.product_category_name_english]));
const productCat = new Map(
  products.map(p => [p.product_id, catEn.get(p.product_category_name) || p.product_category_name || 'unknown'])
);

// gộp các dòng item thành một dòng cho mỗi đơn
const agg = new Map();
for (const it of items) {
  let a = agg.get(it.order_id);
  if (!a) {
    a = { itemCount: 0, price: 0, freight: 0, category: productCat.get(it.product_id) || 'unknown' };
    agg.set(it.order_id, a);
  }
  a.itemCount += 1;
  a.price += Number(it.price);
  a.freight += Number(it.freight_value);
}

// phương thức thanh toán chính (lần thanh toán đầu tiên)
const payType = new Map();
for (const p of payments) {
  if (p.payment_sequential === '1') payType.set(p.order_id, p.payment_type);
}

const rows = [];
for (const o of orders) {
  const a = agg.get(o.order_id);
  const c = customerById.get(o.customer_id);
  if (!a || !c) continue; // bỏ đơn không có sản phẩm
  const price = round2(a.price);
  const freight = round2(a.freight);
  rows.push({
    orderCode: o.order_id.slice(0, 8).toUpperCase(),
    city: c.customer_city,
    state: c.customer_state,
    category: a.category,
    status: o.order_status,
    payment: payType.get(o.order_id) || 'unknown',
    items: a.itemCount,
    price,
    freight,
    total: round2(price + freight),
    createdAt: new Date(o.order_purchase_timestamp.replace(' ', 'T') + 'Z').toISOString(),
  });
}
console.log(`Valid orders: ${rows.length}`);

// xáo trộn có seed (mulberry32) để lấy mẫu tái hiện được
function mulberry32(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(42);
for (let i = rows.length - 1; i > 0; i--) {
  const j = Math.floor(rand() * (i + 1));
  [rows[i], rows[j]] = [rows[j], rows[i]];
}

fs.mkdirSync('public/data', { recursive: true });
for (const [label, n] of [['1k', 1000], ['10k', 10000], ['50k', 50000],
    ['full', rows.length]
]) {
  const data = rows.slice(0, n).map((r, i) => ({ id: i + 1, ...r }));
  fs.writeFileSync(`public/data/orders-${label}.json`, JSON.stringify(data));
  console.log(`orders-${label}.json: ${data.length} rows`);
}