"""Evaluate saved Part 1 models (model.pt) at a longer length. Writes long_eval.json next to result.json."""
import argparse
import glob
import json
import os

import torch

from models import StateTransformer
from part1 import MODELS, Task, bins_summary, evaluate

p = argparse.ArgumentParser()
p.add_argument("--glob", required=True)
p.add_argument("--eval_len", type=int, default=2048)
p.add_argument("--n_seqs", type=int, default=512)
args = p.parse_args()
edges = [32, 64, 128, 256, 512, 1024, 2048, 4096]
for d in sorted(glob.glob(args.glob)):
    if not os.path.exists(os.path.join(d, "model.pt")) or os.path.exists(os.path.join(d, "long_eval.json")):
        continue
    c = json.load(open(os.path.join(d, "result.json")))["config"]
    task = Task(c["task"], "cuda")
    model = StateTransformer(task.vocab, task.n_out, d=c["d"], d_state=c.get("d_state") or c["d"], **MODELS[c["model"]]).cuda()
    sd = torch.load(os.path.join(d, "model.pt"), map_location="cuda")
    model.load_state_dict({k: v for k, v in sd.items() if not k.startswith("aux_head")})
    acc = evaluate(model, task, c["model"] != "gru", args.eval_len, args.n_seqs, 16)
    res = bins_summary(acc, edges)
    json.dump(dict(eval_len=args.eval_len, bins=res), open(os.path.join(d, "long_eval.json"), "w"))
    print(os.path.basename(d), json.dumps(res), flush=True)
