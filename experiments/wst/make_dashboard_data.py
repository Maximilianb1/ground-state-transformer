"""Build the dashboard's data from results/ and sweeps/ as one JSON file, dashboard_data/all.json.

usage: python make_dashboard_data.py [results_root] [out_dir]
Each dataset is a list of rows under its own key; "meta" holds this script's code.
"""
import glob
import json
import os
import re
import shlex
import sys
from collections import defaultdict
from datetime import datetime

import numpy as np

root = sys.argv[1] if len(sys.argv) > 1 else "results"
out_dir = sys.argv[2] if len(sys.argv) > 2 else "dashboard_data"
os.makedirs(out_dir, exist_ok=True)
CODE = open(__file__, encoding="utf-8").read()
BINS = ["1-32", "33-64", "65-128", "129-256", "257-512"]


def load(pattern):
    groups = defaultdict(list)
    for f in glob.glob(os.path.join(root, pattern, "*", "result.json")):
        name = re.sub(r"_s\d+$", "", os.path.basename(os.path.dirname(f)))
        groups[name].append((os.path.dirname(f), json.load(open(f))))
    return groups


def mean(v):
    v = [x for x in v if x is not None]
    return round(float(np.mean(v)), 4) if v else None


def sd(v):
    v = [x for x in v if x is not None]
    return round(float(np.std(v)), 4) if len(v) > 1 else None


def recipe_label(name):
    fixed = {"tf_L2": "Transformer, 2 layers", "tf_L4": "Transformer, 4 layers", "tf_L8": "Transformer, 8 layers",
             "gru": "GRU only", "hyb_joint": "Hybrid, joint", "hyb_dat": "Hybrid, DAT 40%"}
    if name in fixed:
        return fixed[name]
    base, _, tag = name.partition("_")
    parts = []
    for tok in re.findall(r"d\d\d|aux\d+|p\d\d|rw|ds\d+|pre|joint|sp|long|auxlm|auxs5|aux", tag):
        if tok.startswith("d") and tok[1:].isdigit():
            parts.append(f"DAT {int(tok[1:])}%")
        elif re.fullmatch(r"aux\d+", tok):
            w = tok[3:]
            parts.append("aux " + (w if len(w) == 1 else "0." + w[1:]))
        elif re.fullmatch(r"p\d\d", tok):
            parts.append(f"attn-drop {int(tok[1:])}%")
        elif tok.startswith("ds"):
            parts.append(f"state {tok[2:]}")
        else:
            parts.append({"rw": "re-warm", "pre": "extra steps", "joint": "joint", "sp": "state pretrain",
                          "long": "18k steps", "auxlm": "aux LM", "auxs5": "aux S5", "aux": "aux"}[tok])
    head = "GRU only" if base == "gru" else "Hybrid"
    if "DAT" not in " ".join(parts) and base == "hyb" and "joint" not in parts and parts:
        parts.insert(0, "joint")
    return head + (", " + " + ".join(parts) if parts else "")


def family(name):
    if name.startswith("tf"):
        return "transformer"
    if "aux" in name:
        return "aux"
    if name.startswith("gru"):
        return "gru"
    if name == "hyb_joint" or name.endswith("_ds256") and name.startswith("hyb"):
        return "joint"
    return "curriculum"


ALL = {"built": datetime.now().isoformat(timespec="minutes"),
       "meta": [{"label": "make_dashboard_data.py", "value": CODE, "type": "code", "lang": "python"},
                {"label": "Input", "value": f"{root}/*/*/result.json, sweeps/*.txt"},
                {"label": "Built", "value": datetime.now().isoformat(timespec="minutes")}]}


def write(name, rows, desc):
    ALL[name] = rows
    ALL[name + "_what"] = desc
    print(name, len(rows))


# Part 1 bins, curves, long eval
p1 = defaultdict(list)
for g in (load("part1"), load("sweep_p1")):
    for k, v in g.items():
        p1[k] += v
bins_rows, curve_rows = [], []
pos = sorted({int(round(x)) for x in np.logspace(0, np.log10(512), 60)})
for name, runs in p1.items():
    task, recipe = name.split("_", 1)
    rs = [r for _, r in runs]
    row = dict(task=task, recipe=recipe, label=recipe_label(recipe), family=family(recipe), n=len(rs))
    for b in BINS:
        row["b" + b.replace("-", "_")] = mean([r["bins"].get(b) for r in rs])
    row["sd_257_512"] = sd([r["bins"].get("257-512") for r in rs])
    row["probe_257_512"] = mean([r.get("probe_bins", {}).get("257-512") for r in rs])
    row["zero_257_512"] = mean([r.get("bins_zero_state", {}).get("257-512") for r in rs])
    bins_rows.append(row)
    acc = np.mean([r["per_pos_acc"] for r in rs], axis=0)
    for p in pos:
        curve_rows.append(dict(task=task, recipe=recipe, pos=p, acc=round(float(acc[p - 1]), 4)))
bins_rows.sort(key=lambda r: (r["task"], -(r["b257_512"] or 0)))
write("p1_bins", bins_rows, "Part 1: mean per-position accuracy per length bin, over seeds (train length 32).")
write("p1_curves", curve_rows, "Part 1: per-position accuracy averaged over seeds, sampled at 60 log-spaced positions.")

long_rows = []
lg = defaultdict(list)
for f in glob.glob(os.path.join(root, "*", "*", "long_eval.json")):
    lg[re.sub(r"_s\d+$", "", os.path.basename(os.path.dirname(f)))].append(json.load(open(f))["bins"])
for name, rs in lg.items():
    task, recipe = name.split("_", 1)
    long_rows.append(dict(task=task, recipe=recipe, label=recipe_label(recipe), n=len(rs),
                          b257_512=mean([r.get("257-512") for r in rs]),
                          b513_1024=mean([r.get("513-1024") for r in rs]),
                          b1025_2048=mean([r.get("1025-2048") for r in rs])))
long_rows.sort(key=lambda r: (r["task"], -(r["b1025_2048"] or 0)))
write("p1_long", long_rows, "Part 1: accuracy at 2048 positions (64x train length), from eval_long.py.")

# Part 2A
p2a = defaultdict(list)
for g in (load("part2a"), load("sweep_p2a")):
    for k, v in g.items():
        p2a[k] += v
rows = []
for name, runs in p2a.items():
    rs = [r for _, r in runs]
    lab = {"tf": "Transformer", "hyb_joint": "Hybrid, joint", "hyb_dat": "Hybrid, DAT 20%"}.get(name, recipe_label(name))
    rows.append(dict(run=name, label=lab, n=len(rs), ppl=mean([r["val_ppl"] for r in rs]),
                     ppl_sd=sd([r["val_ppl"] for r in rs]),
                     ppl_zero=mean([r.get("val_ppl_zero_state") for r in rs]),
                     s_per_step=mean([r["s_per_step"] for r in rs])))
rows.sort(key=lambda r: r["ppl"])
write("p2a", rows, "Part 2A: TinyStories validation perplexity (d=384, 6 layers, 9000 steps), mean over seeds.")

# Part 2B
P2B_LAB = {"ft": "Fine-tune + aux (control)", "ft_long": "Fine-tune + aux, 18k steps (control)",
           "hyb_joint": "GPT-2 + GRU, joint", "hyb_freeze": "GPT-2 + GRU, GPT-2 frozen first",
           "hyb_joint_sp": "GPT-2 + GRU, joint, state pretrain", "hyb_freeze_sp": "GPT-2 + GRU, frozen first, state pretrain",
           "gpt2_base": "GPT-2 zero-shot"}
P2B_V1 = {"ft": "Fine-tune, no aux (v1)", "hyb_joint": "GPT-2 + GRU, joint, no aux (v1)",
          "hyb_freeze": "GPT-2 + GRU, frozen first, no aux (v1)", "gpt2_base": "GPT-2 zero-shot"}
P2C_LAB = {"tf": "Transformer", "hyb_joint": "Hybrid, joint", "hyb_auxs5": "Hybrid + aux S5",
           "hyb_aux": "Hybrid + aux S5 + aux LM", "hyb_d10aux": "Hybrid, DAT 10% + aux S5 + aux LM",
           "hyb_auxlm": "Hybrid + aux LM only", "hyb_d10auxs5": "Hybrid, DAT 10% + aux S5",
           "hyb_auxs5w3": "Hybrid + aux S5 ×3", "hyb_auxs5w10": "Hybrid + aux S5 ×10",
           "tf_s5w3": "Transformer, S5 loss ×3 (control)", "hyb_s5w3": "Hybrid joint, S5 loss ×3 (control)",
           "tf_s5w03": "Transformer, S5 loss ×0.3 (control)", "tf_s5w01": "Transformer, S5 loss ×0.1 (control)",
           "hyb_s5w03": "Hybrid joint, S5 loss ×0.3 (control)",
           "tf_s5w003": "Transformer, S5 loss ×0.03 (control)"}
cup_rows, gen_rows = [], []
for d in ("part2b", "part2b_v2"):
    for name, runs in load(d).items():
        F = [r["final"] for _, r in runs]
        variant = name if d == "part2b_v2" else name + "_v1"
        lab = P2B_LAB.get(name, name) if d == "part2b_v2" else P2B_V1.get(name, name)
        for s in ("8", "16", "32", "64", "128"):
            ex = [f.get("cups", {}).get(s, {}).get("exact") for f in F]
            if all(x is None for x in ex):
                continue
            cup_rows.append(dict(variant=variant, label=lab, aux=d == "part2b_v2", swaps=int(s), exact=mean(ex),
                                 exact_sd=sd(ex), state=mean([f.get("cups", {}).get(s, {}).get("state") for f in F]),
                                 n=len(F)))
        gen_rows.append(dict(variant=variant, label=lab, aux=d == "part2b_v2", n=len(F),
                             wiki_ppl=mean([f.get("wikitext_ppl") for f in F]),
                             lambada=mean([f.get("lambada") for f in F]),
                             hellaswag=mean([f.get("hellaswag") for f in F]),
                             exact_16=mean([f.get("cups", {}).get("16", {}).get("exact") for f in F]),
                             exact_128=mean([f.get("cups", {}).get("128", {}).get("exact") for f in F]),
                             exact_16_zero_state=mean([f.get("cups_zero_state", {}).get("16", {}).get("exact") for f in F])))
gen_rows.sort(key=lambda r: (not r["aux"], -(r["exact_128"] or 0)))
write("p2b_cups", cup_rows, "Part 2B: cup-swap exact-match (all 5 cups right) by number of swaps; trained on 1-16 swaps.")
write("p2b_general", gen_rows, "Part 2B: general LM ability after training (WikiText-103 ppl, LAMBADA acc, HellaSwag acc).")

# Part 2C
rows = []
for name, runs in load("part2c").items():
    rs = [r for _, r in runs]
    lab = P2C_LAB.get(name, recipe_label(name))
    row = dict(run=name, label=lab, n=len(rs), ppl=mean([r["val_ppl"] for r in rs]),
               ppl_sd=sd([r["val_ppl"] for r in rs]), ppl_zero=mean([r.get("val_ppl_zero_state") for r in rs]))
    for b in BINS:
        row["s5_" + b.replace("-", "_")] = mean([r["s5_bins"].get(b) for r in rs])
    row["s5_zero_257_512"] = mean([r.get("s5_bins_zero_state", {}).get("257-512") for r in rs])
    longs = [json.load(open(os.path.join(d, "long_eval_s5.json")))["bins"] for d, _ in runs
             if os.path.exists(os.path.join(d, "long_eval_s5.json"))]
    row["s5_1025_2048"] = mean([l.get("1025-2048") for l in longs])
    rows.append(row)
rows.sort(key=lambda r: r["ppl"])
write("p2c", rows, "Part 2C: one model trained on TinyStories + S5 together; val ppl and S5 accuracy by position.")

# Experiment log: one row per sweep line
ROUND = {f"r{i}": f"Round {i}" for i in range(1, 10)}
log_rows, agg = [], {}


def run_dir(cmd):
    a = shlex.split(cmd)
    script = os.path.basename(a[2]) if len(a) > 2 else ""
    opt = {a[i][2:]: (a[i + 1] if i + 1 < len(a) and not a[i + 1].startswith("--") else "1")
           for i in range(len(a)) if a[i].startswith("--")}
    if script in ("eval_long.py", "eval_long_2c.py"):
        return script, opt.get("glob"), None
    out = opt.get("out", "").replace("results", root, 1)
    name = f"{opt.get('model')}{opt.get('tag', '')}"
    if script == "part1.py":
        name = f"{opt.get('task')}_{name}"
    return script, os.path.join(out, f"{name}_s{opt.get('seed', '0')}"), name


for f in sorted(glob.glob("sweeps/r*.txt")):
    rnd = ROUND.get(os.path.basename(f)[:2], "")
    part = {"part1.py": "Part 1", "part2a.py": "2A", "part2b.py": "2B", "part2c.py": "2C", "eval_long.py": "Part 1", "eval_long_2c.py": "2C"}
    for line in open(f, encoding="utf-8"):
        cmds = [c.strip() for c in line.split("|||") if c.strip()]
        if not cmds:
            continue
        st = []
        for c in cmds:
            script, d, name = run_dir(c)
            if script in ("eval_long.py", "eval_long_2c.py"):
                fn = "long_eval.json" if script == "eval_long.py" else "long_eval_s5.json"
                st.append("done" if glob.glob(os.path.join(d.replace("results", root, 1), fn)) else "queued")
            else:
                st.append("done" if os.path.exists(os.path.join(d, "result.json")) else
                          "running" if os.path.isdir(d) else "queued")
        script, _, name = run_dir(cmds[0])
        if script in ("eval_long.py", "eval_long_2c.py"):
            exp, task = "Long eval to 2048 positions", ""
        else:
            task = name.split("_")[0] if script == "part1.py" else ""
            base = name.split("_", 1)[1] if script == "part1.py" else name
            exp = (P2C_LAB.get(base, base) if script == "part2c.py" else P2B_LAB.get(base, base)
                   if script == "part2b.py" else recipe_label(base))
        key = (rnd, part.get(script, ""), task, exp)
        agg.setdefault(key, []).extend(st)
for (rnd, prt, task, exp), st in agg.items():
    status = "done" if all(s == "done" for s in st) else "queued" if all(s == "queued" for s in st) else "running"
    log_rows.append(dict(key=f"{rnd}|{prt}|{task}|{exp}", round=rnd, part=prt, task=task, experiment=exp,
                         runs=len(st), done=st.count("done"),
                         status=status))
write("runs", log_rows, "Every queued experiment line from the overnight sweeps and its status (from result files present).")

json.dump(ALL, open(os.path.join(out_dir, "all.json"), "w"))
