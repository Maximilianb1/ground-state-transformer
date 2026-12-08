"""Summarize Part 1: mean ± std over seeds per (task, model) and position bin; plot accuracy vs position."""
import glob
import json
import os
import sys

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np

root = sys.argv[1] if len(sys.argv) > 1 else "results/part1"
out = sys.argv[2] if len(sys.argv) > 2 else "figures"
os.makedirs(out, exist_ok=True)

MODELS = ["tf_L2", "tf_L4", "tf_L8", "gru", "hyb_joint", "hyb_dat"]
LABELS = {"tf_L2": "Transformer L2", "tf_L4": "Transformer L4", "tf_L8": "Transformer L8",
          "gru": "GRU only", "hyb_joint": "Transformer+GRU (joint)", "hyb_dat": "Transformer+GRU (DAT)"}
COLORS = {"tf_L2": "#c6dbef", "tf_L4": "#6baed6", "tf_L8": "#2171b5",
          "gru": "#969696", "hyb_joint": "#fd8d3c", "hyb_dat": "#238b45"}

runs = {}
for f in glob.glob(os.path.join(root, "*", "result.json")):
    r = json.load(open(f))
    c = r["config"]
    runs.setdefault((c["task"], c["model"]), []).append(r)

lines = []
for task in ["s5", "mod10"]:
    lines.append(f"\n## {task}  (train length 32; mean ± std over seeds)\n")
    header = False
    for m in MODELS:
        rs = runs.get((task, m), [])
        if not rs:
            continue
        bins = list(rs[0]["bins"])
        if not header:
            header = True
            lines.append("| model | n | params | " + " | ".join(bins) + " | zero-state 33-64 | probe 1-32 | probe 33-64 |")
            lines.append("|" + "---|" * (len(bins) + 6))
        cell = lambda key, b: (f"{np.mean([r[key][b] for r in rs]):.3f} ± {np.std([r[key][b] for r in rs]):.3f}"
                               if key in rs[0] else "–")
        lines.append(f"| {LABELS[m]} | {len(rs)} | {rs[0]['params'] / 1e6:.2f}M | "
                     + " | ".join(cell("bins", b) for b in bins)
                     + f" | {cell('bins_zero_state', '33-64')} | {cell('probe_bins', '1-32')} | {cell('probe_bins', '33-64')} |")

    fig, ax = plt.subplots(figsize=(7, 4))
    for m in MODELS:
        rs = runs.get((task, m), [])
        if not rs:
            continue
        acc = np.array([r["per_pos_acc"] for r in rs])
        mu = acc.mean(0)
        x = np.arange(1, len(mu) + 1)
        ax.plot(x, mu, color=COLORS[m], label=f"{LABELS[m]} (n={len(rs)})", lw=1.8)
        if len(rs) > 1:
            ax.fill_between(x, acc.min(0), acc.max(0), color=COLORS[m], alpha=0.15, lw=0)
    ax.axvline(32, color="k", ls="--", lw=0.8)
    ax.text(33, 0.02, "train length", fontsize=8)
    ax.set_xscale("log", base=2)
    ax.set_xlabel("position in sequence")
    ax.set_ylabel("accuracy")
    ax.set_ylim(0, 1.02)
    ax.set_title({"s5": "Cup swaps (S5, non-commutative)", "mod10": "Running sum mod 10 (commutative)"}[task])
    ax.legend(fontsize=7, loc="lower left", frameon=False)
    ax.spines[["top", "right"]].set_visible(False)
    fig.tight_layout()
    fig.savefig(os.path.join(out, f"part1_{task}.png"), dpi=160)

text = "\n".join(lines)
open(os.path.join(out, "part1_summary.md"), "w").write(text)
print(text)
