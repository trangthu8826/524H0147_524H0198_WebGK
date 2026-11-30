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
