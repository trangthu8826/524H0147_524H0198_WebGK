import { Profiler, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Controls from './components/Controls';
import ListV0 from './versions/ListV0';
import ListV1 from './versions/ListV1';
import ListV2 from './versions/ListV2';
import ListV3 from './versions/ListV3';
import ListV4 from './versions/ListV4';

const LISTS = { V0: ListV0, V1: ListV1, V2: ListV2, V3: ListV3, V4: ListV4 };
const LABELS = {
  V0: 'V0 · Baseline',
  V1: 'V1 · React.memo',
  V2: 'V2 · memo + useMemo + useCallback',
  V3: 'V3 · V2 + virtualization (react-window)',
  V4: 'V4 · V2 + memo(List)',
};

export default function App() {
  const [version, setVersion] = useState(() => {
    const v = new URLSearchParams(window.location.search).get('v');
    return v && LISTS[v] ? v : 'V0';
  });
  const [size, setSize] = useState(() => {
    const s = new URLSearchParams(window.location.search).get('size');
    return ['1k', '10k', '50k', 'full'].includes(s) ? s : '10k';
  });
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [status, setStatus] = useState('All');
  const [sortKey, setSortKey] = useState('createdAt');
  const [sortDir, setSortDir] = useState('desc');
  const [selectedId, setSelectedId] = useState(null);

  // state KHÔNG liên quan tới danh sách (kịch bản S3)
  const [counter, setCounter] = useState(0);

  const metricsRef = useRef(null);
  // Expose controlled React state for benchmark experiments.
  useEffect(() => {
    window.__benchControls = {
      version,
      size,
      status,
      category,
      loading,
      error,
      orderCount: orders.length,
      setStatus,
      setCategory,
    };

    return () => {
      delete window.__benchControls;
    };
  }, [version, size, status, category, loading, error, orders]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetch(`/data/orders-${size}.json`)
      .then(r => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then(data => {
        if (!cancelled) {
          setOrders(data);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setError(`Cannot load orders-${size}.json. Did you run "npm run gen-data"?`);
          setLoading(false);
        }
      });
    return () => { cancelled = true; };
  }, [size]);

  const categories = useMemo(
    () => [...new Set(orders.map(o => o.category))].sort(),
    [orders]
  );
  const statuses = useMemo(
    () => [...new Set(orders.map(o => o.status))].sort(),
    [orders]
  );

  const changeVersion = v => {
    setVersion(v);
    window.history.replaceState(null, '', `?v=${v}`);
  };

  const handleSort = useCallback(key => {
    if (key === sortKey) setSortDir(d => (d === 'asc' ? 'desc' : 'asc'));
    else { setSortKey(key); setSortDir('asc'); }
  }, [sortKey]);

  // Ghi thời gian render mỗi lần commit vào ref và window.__renderLog.
  // KHÔNG dùng setState ở đây, vì sẽ gây thêm một lần render làm sai số liệu.
  const handleRender = useCallback((id, phase, actualDuration) => {
    const pending = window.__benchPending;
  
    const entry = {
      version: id,
      phase,
      ms: actualDuration,
      timestamp: performance.now(),
      benchToken: pending?.token ?? null,
      benchAction: pending?.action ?? null,
    };
  
    (window.__renderLog ??= []).push(entry);
  
    if (metricsRef.current) {
      metricsRef.current.textContent =
        `${id} · ${phase} · ${actualDuration.toFixed(2)} ms`;
    }
  }, []);

  const List = LISTS[version];

  return (
    <div className="app">
      <header className="header">
        <h1>Orders Dashboard</h1>
        <span className="badge">{LABELS[version]}</span>
      </header>

      <Controls
        version={version}
        versions={Object.keys(LISTS)}
        onVersionChange={changeVersion}
        size={size}
        onSizeChange={setSize}
        query={query}
        onQueryChange={setQuery}
        category={category}
        onCategoryChange={setCategory}
        status={status}
        onStatusChange={setStatus}
        categories={categories}
        statuses={statuses}
        counter={counter}
        onIncrement={() => setCounter(c => c + 1)}
      />

      <div className="metrics">
        <strong>Last commit:</strong> <span ref={metricsRef}>–</span>
        <button onClick={() => { window.__renderLog = []; }}>Reset log</button>
      </div>

      {error && <p className="summary error">{error}</p>}
      {loading && <p className="summary">Loading...</p>}

      {!loading && !error && (
        <Profiler id={version} onRender={handleRender}>
          <List
            orders={orders}
            query={query}
            category={category}
            status={status}
            sortKey={sortKey}
            sortDir={sortDir}
            onSort={handleSort}
            selectedId={selectedId}
            setSelectedId={setSelectedId}
          />
        </Profiler>
      )}
    </div>
  );
}
