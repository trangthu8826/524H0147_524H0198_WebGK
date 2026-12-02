import csv, glob, math, os, statistics as st

SIZE_ORDER = {'1k': 0, '10k': 1, '50k': 2, 'full': 3}

rows = []
for path in glob.glob('docs/data/benchmark-S[123]-V*-10k.csv'):
    name = os.path.basename(path)  # benchmark-S2-V0-10k.csv
    parts = name[:-4].split('-')
    if len(parts) != 4:
        continue
    _, scen, ver, size = parts
    xs = [float(r['commit_ms']) for r in csv.DictReader(open(path))]
    if len(xs) < 2:
        continue
    s = sorted(xs)
    p95 = s[max(0, math.ceil(0.95 * len(s)) - 1)]
    rows.append((scen, size, ver, len(xs), st.mean(xs), st.median(xs), st.stdev(xs), p95, min(xs), max(xs)))

rows.sort(key=lambda r: (r[0], SIZE_ORDER.get(r[1], 9), r[2]))
header = ['scenario', 'dataset', 'version', 'n', 'mean_ms', 'median_ms', 'sd_ms', 'p95_ms', 'min_ms', 'max_ms']
print(' '.join(f'{h:>10}' for h in header))
for r in rows:
    print(f'{r[0]:>10} {r[1]:>10} {r[2]:>10} {r[3]:>10} ' + ' '.join(f'{x:>10.2f}' for x in r[4:]))

with open('docs/summary.csv', 'w', newline='') as f:
    w = csv.writer(f)
    w.writerow(header)
    for r in rows:
        w.writerow([r[0], r[1], r[2], r[3]] + [round(x, 2) for x in r[4:]])
print('\nĐã ghi docs/summary.csv')
