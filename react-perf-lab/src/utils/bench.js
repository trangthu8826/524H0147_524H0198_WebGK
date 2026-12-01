// Công cụ đo: window.bench('S3' | 'S5', size, mode)
// S3 = bấm nút Unrelated counter, S5 = click chọn hàng luân phiên.
// Bỏ lần commit đầu (warm-up), chỉ giữ n-1 lần.
window.bench = async (scenario, size = '10k', mode = 'prof', n = 11) => {
  window.__renderLog = [];
  for (let i = 0; i < n; i++) {
    if (scenario === 'S3') {
      document.querySelector('.counter').click();
    } else if (scenario === 'S5') {
      document.querySelectorAll('.row:not(.header-row)')[(i % 2) + 1].click();
    } else {
      throw new Error('Unknown scenario: ' + scenario);
    }
    await new Promise(r => setTimeout(r, 2000));
  }

  const entries = window.__renderLog.filter(r => r.phase === 'update').slice(1);
  const xs = entries.map(r => r.ms);
  const mean = xs.reduce((a, b) => a + b, 0) / xs.length;
  const sorted = [...xs].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const median = sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  const sd = Math.sqrt(xs.reduce((a, b) => a + (b - mean) ** 2, 0) / (xs.length - 1));
  const version = entries[0]?.version;

  const csv =
    entries.map((r, i) => `${r.version},${scenario},${size},${i + 1},${r.ms},${mode},`).join('\n') + '\n';

  return {
    csv,
    summary: {
      version, scenario, n: xs.length,
      mean: +mean.toFixed(1), median: +median.toFixed(1), sd: +sd.toFixed(1),
      min: Math.min(...xs), max: Math.max(...xs),
    },
  };
};



// S1 - Order Status Filtering Benchmark
// Measures React Profiler actualDuration for All -> delivered.
// First iteration is warm-up and is excluded.

window.benchS1 = async (n = 11) => {
  if (!Number.isInteger(n) || n < 2) {
    throw new Error('n must be an integer >= 2');
  }

  if (window.__benchRunning) {
    throw new Error('Another benchmark is already running');
  }

  const controls = window.__benchControls;

  if (!controls || controls.loading || controls.error) {
    throw new Error('Dashboard is not ready');
  }

  const version = controls.version;
  const size = controls.size;
  const orderCount = controls.orderCount;

  const expectedSizes = {
    '1k': 1000,
    '10k': 10000,
    '50k': 50000,
    full: 98666,
  };

  if (orderCount !== expectedSizes[size]) {
    throw new Error(
      `Dataset mismatch: expected ${expectedSizes[size]}, got ${orderCount}`
    );
  }

  const statusElement = document.getElementById('status-filter');

  if (!statusElement) {
    throw new Error('Cannot find #status-filter');
  }

  if (![...statusElement.options].some(option => option.value === 'delivered')) {
    throw new Error('Status "delivered" is unavailable');
  }

  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

  const waitUntil = async (condition, timeout = 30000) => {
    const started = performance.now();

    while (performance.now() - started < timeout) {
      const result = condition();

      if (result) return result;

      await wait(20);
    }

    throw new Error('Timeout waiting for React update');
  };

  const checkEnvironment = () => {
    const current = window.__benchControls;

    if (
      !current ||
      current.loading ||
      current.error ||
      current.version !== version ||
      current.size !== size ||
      current.orderCount !== orderCount
    ) {
      throw new Error('Benchmark environment changed during the run');
    }

    return current;
  };

  const transition = async (target, iteration) => {
    const current = checkEnvironment();

    if (current.status === target) {
      return null;
    }

    const token = `S1-${version}-${iteration}-${target}`;

    window.__benchPending = {
      token,
      action: `${current.status}->${target}`,
    };

    try {
      current.setStatus(target);

      const entry = await waitUntil(() => {
        const next = checkEnvironment();

        const matched = (window.__renderLog ?? []).find(
          row =>
            row.benchToken === token &&
            row.version === version &&
            row.phase === 'update'
        );

        const statusUpdated =
          next.status === target &&
          document.getElementById('status-filter')?.value === target;

        return matched && statusUpdated ? matched : null;
      });

      // Allow the browser to settle before the next action.
      await new Promise(resolve => requestAnimationFrame(resolve));
      await wait(100);

      return entry;
    } finally {
      window.__benchPending = null;
    }
  };

  const percentile = (values, p) => {
    const sorted = [...values].sort((a, b) => a - b);
    const index = Math.ceil(p * sorted.length) - 1;
    return sorted[Math.max(0, index)];
  };

  window.__benchRunning = true;
  window.__benchPending = null;
  window.__renderLog = [];

  const results = [];

  try {
    console.log(`Starting S1: ${version}, ${size}, ${n} iterations`);

    // Ensure each run begins from Status = All.
    await transition('All', 'initial');
    await wait(300);

    for (let i = 0; i < n; i++) {
      checkEnvironment();

      // Reset action: excluded from the measurement.
      await transition('All', `reset-${i}`);

      await wait(200);

      // Measured action: All -> delivered.
      const entry = await transition('delivered', i);

      if (!entry || !Number.isFinite(entry.ms)) {
        throw new Error(`Invalid measurement at iteration ${i}`);
      }

      // Skip iteration 0 as warm-up.
      if (i > 0) {
        results.push({
          version,
          dataset: size,
          iteration: i,
          from_status: 'All',
          to_status: 'delivered',
          commit_ms: entry.ms,
        });
      }

      console.log(
        `S1 ${version} iteration ${i + 1}/${n}: ` +
        `${entry.ms.toFixed(2)} ms` +
        (i === 0 ? ' (warm-up)' : '')
      );
    }

    const values = results.map(row => row.commit_ms);
    const count = values.length;

    const mean = values.reduce((a, b) => a + b, 0) / count;
    const sorted = [...values].sort((a, b) => a - b);

    const midpoint = Math.floor(count / 2);

    const median = count % 2
      ? sorted[midpoint]
      : (sorted[midpoint - 1] + sorted[midpoint]) / 2;

    const sd = count > 1
      ? Math.sqrt(
          values.reduce((sum, x) => sum + (x - mean) ** 2, 0) /
          (count - 1)
        )
      : 0;

    const summary = {
      scenario: 'S1',
      version,
      dataset: size,
      totalOrders: orderCount,
      warmup: 1,
      samples: count,
      mean_ms: Number(mean.toFixed(2)),
      median_ms: Number(median.toFixed(2)),
      sd_ms: Number(sd.toFixed(2)),
      p95_ms: Number(percentile(values, 0.95).toFixed(2)),
      min_ms: Number(Math.min(...values).toFixed(2)),
      max_ms: Number(Math.max(...values).toFixed(2)),
    };

    const header =
      'version,dataset,iteration,from_status,to_status,commit_ms';

    const csvRows = results.map(row =>
      [
        row.version,
        row.dataset,
        row.iteration,
        row.from_status,
        row.to_status,
        row.commit_ms.toFixed(4),
      ].join(',')
    );

    const csv = [header, ...csvRows].join('\n') + '\n';

    window.__benchS1Result = {
      summary,
      results,
      csv,
    };

    console.table(summary);

    return window.__benchS1Result;
  } finally {
    window.__benchPending = null;
    window.__benchRunning = false;
  }
};

// Download the most recent S1 benchmark results.
window.downloadBenchS1 = () => {
  const result = window.__benchS1Result;

  if (!result) {
    throw new Error('Run window.benchS1() first');
  }

  const blob = new Blob([result.csv], {
    type: 'text/csv;charset=utf-8',
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');

  link.href = url;
  link.download =
    `benchmark-S1-${result.summary.version}-${result.summary.dataset}.csv`;

  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

// ===== S2 - Category filter (All -> health_beauty) =====
window.benchS2 = async (n = 11) => {
  if (!Number.isInteger(n) || n < 2) {
    throw new Error('n must be an integer >= 2');
  }

  if (window.__benchRunning) {
    throw new Error('Another benchmark is already running');
  }

  const controls = window.__benchControls;

  if (!controls || controls.loading || controls.error) {
    throw new Error('Dashboard is not ready');
  }

  const version = controls.version;
  const size = controls.size;
  const orderCount = controls.orderCount;

  const expectedSizes = {
    '1k': 1000,
    '10k': 10000,
    '50k': 50000,
    full: 98666,
  };

  if (orderCount !== expectedSizes[size]) {
    throw new Error(
      `Dataset mismatch: expected ${expectedSizes[size]}, got ${orderCount}`
    );
  }

  const statusElement = document.getElementById('category-filter');

  if (!statusElement) {
    throw new Error('Cannot find #category-filter');
  }

  if (![...statusElement.options].some(option => option.value === 'health_beauty')) {
    throw new Error('Category "health_beauty" is unavailable');
  }

  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

  const waitUntil = async (condition, timeout = 30000) => {
    const started = performance.now();

    while (performance.now() - started < timeout) {
      const result = condition();

      if (result) return result;

      await wait(20);
    }

    throw new Error('Timeout waiting for React update');
  };

  const checkEnvironment = () => {
    const current = window.__benchControls;

    if (
      !current ||
      current.loading ||
      current.error ||
      current.version !== version ||
      current.size !== size ||
      current.orderCount !== orderCount
    ) {
      throw new Error('Benchmark environment changed during the run');
    }

    return current;
  };

  const transition = async (target, iteration) => {
    const current = checkEnvironment();

    if (current.category === target) {
      return null;
    }

    const token = `S2-${version}-${iteration}-${target}`;

    window.__benchPending = {
      token,
      action: `${current.category}->${target}`,
    };

    try {
      current.setCategory(target);

      const entry = await waitUntil(() => {
        const next = checkEnvironment();

        const matched = (window.__renderLog ?? []).find(
          row =>
            row.benchToken === token &&
            row.version === version &&
            row.phase === 'update'
        );

        const statusUpdated =
          next.category === target &&
          document.getElementById('category-filter')?.value === target;

        return matched && statusUpdated ? matched : null;
      });

      // Allow the browser to settle before the next action.
      await new Promise(resolve => requestAnimationFrame(resolve));
      await wait(100);

      return entry;
    } finally {
      window.__benchPending = null;
    }
  };

  const percentile = (values, p) => {
    const sorted = [...values].sort((a, b) => a - b);
    const index = Math.ceil(p * sorted.length) - 1;
    return sorted[Math.max(0, index)];
  };

  window.__benchRunning = true;
  window.__benchPending = null;
  window.__renderLog = [];

  const results = [];

  try {
    console.log(`Starting S2: ${version}, ${size}, ${n} iterations`);

    // Ensure each run begins from Status = All.
    await transition('All', 'initial');
    await wait(300);

    for (let i = 0; i < n; i++) {
      checkEnvironment();

      // Reset action: excluded from the measurement.
      await transition('All', `reset-${i}`);

      await wait(200);

      // Measured action: All -> health_beauty.
      const entry = await transition('health_beauty', i);

      if (!entry || !Number.isFinite(entry.ms)) {
        throw new Error(`Invalid measurement at iteration ${i}`);
      }

      // Skip iteration 0 as warm-up.
      if (i > 0) {
        results.push({
          version,
          dataset: size,
          iteration: i,
          from_value: 'All',
          to_value: 'health_beauty',
          commit_ms: entry.ms,
        });
      }

      console.log(
        `S2 ${version} iteration ${i + 1}/${n}: ` +
        `${entry.ms.toFixed(2)} ms` +
        (i === 0 ? ' (warm-up)' : '')
      );
    }

    const values = results.map(row => row.commit_ms);
    const count = values.length;

    const mean = values.reduce((a, b) => a + b, 0) / count;
    const sorted = [...values].sort((a, b) => a - b);

    const midpoint = Math.floor(count / 2);

    const median = count % 2
      ? sorted[midpoint]
      : (sorted[midpoint - 1] + sorted[midpoint]) / 2;

    const sd = count > 1
      ? Math.sqrt(
          values.reduce((sum, x) => sum + (x - mean) ** 2, 0) /
          (count - 1)
        )
      : 0;

    const summary = {
      scenario: 'S2',
      version,
      dataset: size,
      totalOrders: orderCount,
      warmup: 1,
      samples: count,
      mean_ms: Number(mean.toFixed(2)),
      median_ms: Number(median.toFixed(2)),
      sd_ms: Number(sd.toFixed(2)),
      p95_ms: Number(percentile(values, 0.95).toFixed(2)),
      min_ms: Number(Math.min(...values).toFixed(2)),
      max_ms: Number(Math.max(...values).toFixed(2)),
    };

    const header =
      'version,dataset,iteration,from_value,to_value,commit_ms';

    const csvRows = results.map(row =>
      [
        row.version,
        row.dataset,
        row.iteration,
        row.from_value,
        row.to_value,
        row.commit_ms.toFixed(4),
      ].join(',')
    );

    const csv = [header, ...csvRows].join('\n') + '\n';

    window.__benchS2Result = {
      summary,
      results,
      csv,
    };

    console.table(summary);

    return window.__benchS2Result;
  } finally {
    window.__benchPending = null;
    window.__benchRunning = false;
  }
};

// Download the most recent S2 benchmark results.
window.downloadBenchS2 = () => {
  const result = window.__benchS2Result;

  if (!result) {
    throw new Error('Run window.benchS2() first');
  }

  const blob = new Blob([result.csv], {
    type: 'text/csv;charset=utf-8',
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');

  link.href = url;
  link.download =
    `benchmark-S2-${result.summary.version}-${result.summary.dataset}.csv`;

  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
};