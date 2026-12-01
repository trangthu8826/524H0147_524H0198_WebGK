export default function Controls(props) {
  return (
    <section className="controls">
      <label>
        Version
        <select value={props.version} onChange={e => props.onVersionChange(e.target.value)}>
          {props.versions.map(v => <option key={v} value={v}>{v}</option>)}
        </select>
      </label>

      <label>
        Dataset size
        <select value={props.size} onChange={e => props.onSizeChange(e.target.value)}>
          <option value="1k">1,000</option>
          <option value="10k">10,000</option>
          <option value="50k">50,000</option>
          <option value="full">98,666 (Full Olist)</option>
        </select>
      </label>

      <label>
        Search city
        <input
          type="text"
          value={props.query}
          onChange={e => props.onQueryChange(e.target.value)}
          placeholder="e.g. sao paulo"
        />
      </label>

      <label>
        Category
        <select
          id="category-filter"
          value={props.category}
          onChange={e => props.onCategoryChange(e.target.value)}
        >
          <option>All</option>
          {props.categories.map(c => <option key={c}>{c}</option>)}
        </select>
      </label>

      <label>
        Status
        <select
          id="status-filter"
          data-testid="status-filter"
          value={props.status}
          onChange={e => props.onStatusChange(e.target.value)}
        >
          <option value="All">All</option>
          {props.statuses.map(s => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </label>

      <button className="counter" onClick={props.onIncrement}>
        Unrelated counter: {props.counter}
      </button>
    </section>
  );
}
