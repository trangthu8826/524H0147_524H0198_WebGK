# Orders Dashboard — React Performance Lab

A MIDTERM ESSAY & PRACTICAL PROJECT (Topic 3: React) for the Web Programming course. The dashboard displays orders from the Olist dataset and compares render times across five React list implementations.

Users can search by city, filter by category and status, sort by clicking column headers, and select a row. The dashboard also lets users switch between list implementations and dataset sizes.

### Members
Phan Thu Trang - 524H0198
Nguyễn Thái Cầm - 524H0147

## Getting started

Install Node.js **22.12 or later** and npm. The dashboard runs in the browser and reads local JSON files. Setup requires neither a database nor a login.

### From the ZIP archive

Extract `524H0147_524H0198.zip`. From the directory containing the extracted `524H0147_524H0198/` folder, run the following commands.

```bash
cd 524H0147_524H0198/react-perf-lab
npm ci
npm run dev
```

### From a Git checkout

From the repository root, run the following commands.

```bash
cd react-perf-lab
npm ci
npm run dev
```

For development, open the address printed by Vite, which defaults to [http://localhost:5173](http://localhost:5173). For the profiling demo and benchmark, follow the [benchmark instructions](#running-the-benchmarks) and open [http://localhost:4173](http://localhost:4173). The dashboard starts with **V0** and **10,000 orders**. Use a URL such as `/?v=V3&size=10k` to open a specific configuration.

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm run build` | Create a production build in `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run build:profile` | Create a production build with React Profiler enabled in `dist-profiling/` |
| `npm run preview:profile` | Serve the profiling build on port 4173 |
| `npm run lint` | Check the source code with Oxlint |
| `npm run gen-data` | Regenerate the JSON files from the CSV files in `data-raw/` |

## Dataset

The project uses the Brazilian E-Commerce Public Dataset by Olist. The `build-olist.mjs` script joins orders, customers, order items, products, payments, and category translations. Each dashboard row represents one order with customer information and at least one item. The script assigns the order the category of the first item it reads for that order. [Olist dataset](https://www.kaggle.com/datasets/olistbr/brazilian-ecommerce) · [build-olist.mjs](scripts/build-olist.mjs)

The script shuffles the orders with seed `42` and writes four files to `public/data/`. The 1k, 10k, and 50k datasets contain the first 1,000, 10,000, and 50,000 orders from the same shuffled list.

| File | Orders |
| --- | ---: |
| `orders-1k.json` | 1,000 |
| `orders-10k.json` | 10,000 |
| `orders-50k.json` | 50,000 |
| `orders-full.json` | 98,666 |

The Git repository includes the 1k and 10k JSON files. If you want to use the 50k or Full option from a fresh clone, download the Olist dataset linked above and place these six CSV files directly in `react-perf-lab/data-raw/`.

- `olist_orders_dataset.csv`
- `olist_customers_dataset.csv`
- `olist_order_items_dataset.csv`
- `olist_products_dataset.csv`
- `olist_order_payments_dataset.csv`
- `product_category_name_translation.csv`

From `react-perf-lab/`, run `npm run gen-data` after installing the npm dependencies. The command regenerates all four JSON files in `public/data/`.

## List implementations

| Version | Implementation |
| --- | --- |
| V0 | Baseline. Filters and sorts the data during list rendering and renders each row directly. |
| V1 | Wraps each row in `React.memo`. The list still creates a new row-selection callback on every render. |
| V2 | Uses `useMemo` to cache the filtered and sorted results and `useCallback` to keep the row-selection callback stable. |
| V3 | Extends V2 with `react-window` to render the visible rows and a small buffer of nearby rows during scrolling. |
| V4 | Wraps the V2 list in `React.memo` so it can skip rendering when its props stay the same. |

## Running the benchmarks

From `react-perf-lab/`, build and serve the profiling version.

```bash
npm run build:profile
npm run preview:profile
```

Open [http://localhost:4173](http://localhost:4173), select **Version** and **Dataset size**, and wait for the data to load. Before each run, reload the page with the same configuration or clear the search query and set **Category** and **Status** to **All**. Run each scenario in the browser's DevTools Console. Use the same machine, browser, window size, and dataset when comparing versions.

| Scenario | Measured action | Console command |
| --- | --- | --- |
| S1 | Change **Status** from `All` to `delivered` | `await window.benchS1(31)` |
| S2 | Change **Category** from `All` to `health_beauty` | `await window.benchS2(31)` |
| S3 | Click **Unrelated counter** to update application state | `await window.bench('S3', '10k', 'prof', 31)` |

- **S1 and S2.** After the run, use `window.downloadBenchS1()` or `window.downloadBenchS2()` to download the CSV. The benchmark discards the first run as a warm-up and records only the transition from `All` to the target filter value.
- **S3.** The command returns a `summary` object and a `csv` string. The `'10k'` argument labels the CSV, so select the matching dataset size in the dashboard before running the command. In Chrome or Edge, use the following commands to copy the results with the CSV header.

  ```js
  const result = await window.bench('S3', '10k', 'prof', 31)
  console.table(result.summary)
  copy('version,scenario,dataset,run,commit_ms,mode,notes\n' + result.csv)
  ```

  Save the copied text as `docs/data/benchmark-S3-V0-10k.csv` or use the filename that matches the version and dataset size you measured.

The `commit_ms` column contains React Profiler's `actualDuration`, the time React spent rendering the list subtree for that update. JSON loading, browser painting, and end-to-end interaction latency fall outside this measurement. The dashboard displays the latest sample under **Last commit**.

## Included results

The 10,000-order benchmark covers S1, S2, and S3 for all five versions. Each configuration contains 30 measured samples after warm-up. Pilot S1 results for V0–V3 at 1,000 orders are also included. The table shows median render times in milliseconds. [Raw CSV files](docs/data/) · [Summary CSV](docs/summary.csv) · [Median and P95 chart](docs/react-benchmark-10k.png) · [Profiler screenshots](docs/screenshots/)

| Scenario (10k) | V0 | V1 | V2 | V3 | V4 |
| --- | ---: | ---: | ---: | ---: | ---: |
| S1 · Status filtering | 158.85 | 159.90 | 7.50 | 5.10 | 6.85 |
| S2 · Category filtering | 37.60 | 38.60 | 9.90 | 6.65 | 11.00 |
| S3 · Counter increment | 559.70 | 566.45 | 160.75 | 1.75 | 0.00 |

V3 recorded the lowest median in both filtering scenarios, S1 and S2. In S3, the list props stay the same, allowing V4 to skip rendering the list. The `0.00` median reflects the resolution of the React Profiler measurements.

From `react-perf-lab/`, use Python 3 to regenerate the summary from the 10k CSV files for S1–S3 and rebuild the chart. The chart script requires Matplotlib in the same Python environment.

```bash
python3 scripts/summarize.py
python3 scripts/plot_benchmark.py
```

On Windows, use `py` in place of `python3`.

## Project structure

| Path | Contents |
| --- | --- |
| `src/App.jsx` | Dashboard, data loading, filter state, and React Profiler logging |
| `src/components/` | Dashboard controls, table header, and order rows |
| `src/versions/` | Five list implementations, V0–V4 |
| `src/utils/query.js` | Order filtering and sorting logic |
| `src/utils/bench.js` | Functions for measuring render times and exporting results |
| `data-raw/` and `public/data/` | Original Olist CSV files and the JSON files used by the dashboard |
| `scripts/` | JSON dataset generation, benchmark summarization, and chart generation |
| `docs/data/` and `docs/screenshots/` | Raw benchmark CSV files and experiment screenshots |

## Submission Links

- [GitHub repository](https://github.com/trangthu8826/524H0147_524H0198_WebGK)
- [Technical walkthrough video](https://youtu.be/mGFHIK2QaCk?si=hW_BwMwf12Dx3koW)