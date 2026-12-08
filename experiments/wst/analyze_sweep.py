"""Aggregate sweep results (mean ± std over seeds) for Part 1, 2A and 2B.

usage: python analyze_sweep.py [results_root] [out_md]
"""
import glob
import json
import os
import re
import sys
from collections import defaultdict

import numpy as np

root = sys.argv[1] if len(sys.argv) > 1 else "results"
out_md = sys.argv[2] if len(sys.argv) > 2 else "figures/sweep_summary.md"
os.makedirs(os.path.dirname(out_md), exist_ok=True)


def load(pattern):
    groups = defaultdict(list)
    for f in glob.glob(os.path.join(root, pattern, "*", "result.json")):
        name = re.sub(r"_s\d+$", "", os.path.basename(os.path.dirname(f)))
        groups[(os.path.basename(os.path.dirname(os.path.dirname(f))), name)].append(json.load(open(f)))
    return groups


def ms(vals, fmt="{:.3f}"):
    vals = [v for v in vals if v is not None]
    if not vals:
        return "–"
    return (fmt + " ± " + fmt).format(np.mean(vals), np.std(vals))


lines = ["# Sweep summary\n"]

# Part 1
p1 = load("part1") | load("sweep_p1")
for task in ("s5", "mod10"):
    lines.append(f"\n## Part 1 – {task} (train len 32)\n")
    lines.append("| run | n | 1-32 | 33-64 | 65-128 | 129-256 | 257-512 | probe 257-512 |")
    lines.append("|---|---|---|---|---|---|---|---|")
    rows = []
    for (d, name), rs in p1.items():
        if not name.startswith(task + "_"):
            continue
        b = {k: [r["bins"].get(k) for r in rs] for k in ("1-32", "33-64", "65-128", "129-256", "257-512")}
        pr = [r.get("probe_bins", {}).get("257-512") for r in rs]
        rows.append((np.mean([x for x in b["257-512"] if x is not None] or [0]), name, len(rs), b, pr))
    for _, name, n, b, pr in sorted(rows, key=lambda r: r[0], reverse=True):
        lines.append(f"| {name[len(task) + 1:]} | {n} | " + " | ".join(ms(v) for v in b.values()) + f" | {ms(pr)} |")

# Part 2A
p2a = load("part2a") | load("sweep_p2a")
lines.append("\n## Part 2A – TinyStories val perplexity\n")
lines.append("| run | n | val ppl | ppl state zeroed | s/step | gpus |")
lines.append("|---|---|---|---|---|---|")
for (d, name), rs in sorted(p2a.items(), key=lambda kv: np.mean([r["val_ppl"] for r in kv[1]])):
    lines.append(f"| {name} | {len(rs)} | {ms([r['val_ppl'] for r in rs])} | "
                 f"{ms([r.get('val_ppl_zero_state') for r in rs], '{:.1f}')} | "
                 f"{ms([r['s_per_step'] for r in rs], '{:.2f}')} | {','.join(sorted({r['gpu'][-7:] for r in rs}))} |")

# Part 2B
p2b = load("part2b") | load("part2b_v2") | load("p2b_gate")
lines.append("\n## Part 2B – GPT-2 retrofit (cups: exact-match, chance 1/120; state = aux head at last swap)\n")
swaps = ["8", "16", "32", "64", "128"]
lines.append("| run | n | wiki ppl | LAMBADA | HellaSwag | " + " | ".join(f"exact@{s}" for s in swaps)
             + " | " + " | ".join(f"state@{s}" for s in swaps) + " | exact@16 state zeroed |")
lines.append("|" + "---|" * (6 + 2 * len(swaps)))
for (d, name), rs in sorted(p2b.items()):
    F = [r["final"] for r in rs]
    g = lambda key: ms([f.get(key) for f in F])
    cup = lambda s, k: ms([f["cups"].get(s, {}).get(k) for f in F])
    lines.append(f"| {d}/{name} | {len(rs)} | {ms([f.get('wikitext_ppl') for f in F], '{:.2f}')} | {g('lambada')} | "
                 f"{g('hellaswag')} | " + " | ".join(cup(s, "exact") for s in swaps) + " | "
                 + " | ".join(cup(s, "state") for s in swaps) + " | "
                 + ms([f.get("cups_zero_state", {}).get("16", {}).get("exact") for f in F]) + " |")

# Part 2C
p2c = load("part2c")
bins = ["1-32", "33-64", "65-128", "129-256", "257-512"]
lines.append("\n## Part 2C – one model: TinyStories LM + S5 (train len 32)\n")
lines.append("| run | n | val ppl | " + " | ".join(f"S5 {b}" for b in bins) + " | ppl state zeroed | S5 257-512 state zeroed |")
lines.append("|" + "---|" * (5 + len(bins)))
for (d, name), rs in sorted(p2c.items(), key=lambda kv: np.mean([r["val_ppl"] for r in kv[1]])):
    lines.append(f"| {name} | {len(rs)} | {ms([r['val_ppl'] for r in rs])} | "
                 + " | ".join(ms([r["s5_bins"].get(b) for r in rs]) for b in bins) + " | "
                 + ms([r.get("val_ppl_zero_state") for r in rs], "{:.1f}") + " | "
                 + ms([r.get("s5_bins_zero_state", {}).get("257-512") for r in rs]) + " |")

# Part 1 long eval (2048)
long_rows = defaultdict(list)
for f in glob.glob(os.path.join(root, "*", "*", "long_eval.json")):
    long_rows[re.sub(r"_s\d+$", "", os.path.basename(os.path.dirname(f)))].append(json.load(open(f))["bins"])
if long_rows:
    lb = ["257-512", "513-1024", "1025-2048"]
    lines.append("\n## Part 1 – long eval (train len 32, test to 2048)\n")
    lines.append("| run | n | " + " | ".join(lb) + " |")
    lines.append("|" + "---|" * (2 + len(lb)))
    for name, rs in sorted(long_rows.items(), key=lambda kv: -np.mean([r.get("1025-2048", 0) for r in kv[1]])):
        lines.append(f"| {name} | {len(rs)} | " + " | ".join(ms([r.get(b) for r in rs]) for b in lb) + " |")

text = "\n".join(lines)
open(out_md, "w", encoding="utf-8").write(text)
print(text)
