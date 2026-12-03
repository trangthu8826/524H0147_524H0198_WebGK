import csv
from pathlib import Path

import matplotlib.pyplot as plt

# Paths are relative to the project root.
project_root = Path(__file__).resolve().parents[1]
input_file = project_root / "docs" / "summary.csv"
output_file = project_root / "docs" / "react-benchmark-10k.png"

# Index the summary by scenario and version.
with input_file.open(encoding="utf-8-sig", newline="") as file:
    results = {
        (row["scenario"], row["version"]): row
        for row in csv.DictReader(file)
        if row["dataset"] == "10k"
    }

scenarios = {
    "S1": "Order status filter",
    "S2": "Category filter",
    "S3": "Unrelated counter update",
}
versions = ["V0", "V1", "V2", "V3", "V4"]
positions = list(range(len(versions)))

fig, axes = plt.subplots(1, 3, figsize=(13, 4.5), layout="constrained")
fig.suptitle("React list render time on 10,000 orders", fontsize=16)

for ax, (scenario, title) in zip(axes, scenarios.items()):
    median = [float(results[scenario, v]["median_ms"]) for v in versions]
    p95 = [float(results[scenario, v]["p95_ms"]) for v in versions]

    median_bars = ax.barh(
        [y - 0.18 for y in positions], median,
        height=0.32, color="#9CC9EB", label="Median",
    )
    p95_bars = ax.barh(
        [y + 0.18 for y in positions], p95,
        height=0.32, color="#F3B7CF", label="P95",
    )

    ax.bar_label(median_bars, fmt="%.2f", padding=3, fontsize=8)
    ax.bar_label(p95_bars, fmt="%.2f", padding=3, fontsize=8)
    ax.set_yticks(positions, versions)
    ax.invert_yaxis()
    ax.set_xlim(0, max(p95) * 1.30)
    ax.set_title(f"{scenario} — {title}", fontsize=11)
    ax.set_xlabel("Render time (ms)")
    ax.set_axisbelow(True)
    ax.grid(axis="x", alpha=0.3)

axes[0].legend(loc="lower right")
fig.savefig(output_file, dpi=300)
plt.close(fig)

print(f"Saved: {output_file}")