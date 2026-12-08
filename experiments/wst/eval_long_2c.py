"""Evaluate saved Part 2C models (model.pt) on S5 at a longer length. Writes long_eval_s5.json next to result.json."""
import argparse
import glob
import json
import os

import torch
import torch.nn as nn

from models import StateTransformer
from part1 import Task, bins_summary
from part2a import VOCAB
from part2c import s5_eval

p = argparse.ArgumentParser()
p.add_argument("--glob", default="results/part2c/*")
p.add_argument("--eval_len", type=int, default=2048)
p.add_argument("--n_seqs", type=int, default=512)
args = p.parse_args()
edges = [32, 64, 128, 256, 512, 1024, 2048]
dtype = torch.bfloat16 if torch.cuda.get_device_capability()[0] >= 8 else torch.float16
task = Task("s5", "cuda")
for d in sorted(glob.glob(args.glob)):
    if not os.path.exists(os.path.join(d, "model.pt")) or os.path.exists(os.path.join(d, "long_eval_s5.json")):
        continue
    c = json.load(open(os.path.join(d, "result.json")))["config"]
    model = StateTransformer(VOCAB, VOCAB, d=c["d"], n_layers=c["layers"], n_heads=c["heads"],
                             use_gru=c["model"] == "hyb", d_state=c["d"]).cuda()
    model.head.weight = model.emb.weight
    model.s5_head = nn.Linear(c["d"], 120).cuda()
    sd = torch.load(os.path.join(d, "model.pt"), map_location="cuda")
    model.load_state_dict({k: v for k, v in sd.items() if not k.startswith("aux_")})
    acc = s5_eval(model, task, args.eval_len, args.n_seqs, dtype, bs=16)
    res = bins_summary(acc, edges)
    json.dump(dict(eval_len=args.eval_len, bins=res), open(os.path.join(d, "long_eval_s5.json"), "w"))
    print(os.path.basename(d), json.dumps(res), flush=True)
