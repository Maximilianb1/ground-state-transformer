"""Part 1: state tracking with length generalization.

Tasks (per-position labels):
  s5    cup swaps: 10 transposition tokens acting on 5 cups; label = current arrangement (120 classes)
  mod10 digits 0-9; label = running sum mod 10

Models:
  tf_L{2,4,8}   RoPE transformer
  gru           GRU + MLP blocks, attention permanently off
  hyb_joint     transformer L4 + GRU, trained jointly from step 0
  hyb_dat       transformer L4 + GRU, attention off for the first dat_frac of training (Phan et al. 2025)
  hyb           transformer L4 + GRU, recipe set by flags (sweeps):
                  --dat_frac      attention off for the first fraction of steps (0 = joint)
                  --attn_off_p    after that, attention is off on each step with this probability
                  --aux           weight of an auxiliary loss on a linear head reading s_t alone
                  --rewarm        LR re-warm length (steps) when attention switches on

Train on length train_len, evaluate per-position accuracy on length eval_len sequences.
"""
import argparse
import itertools
import json
import math
import os
import random
import time

import numpy as np
import torch
import torch.nn.functional as F

from models import StateTransformer, n_params

PERMS = list(itertools.permutations(range(5)))
PERM_ID = {p: i for i, p in enumerate(PERMS)}
SWAPS = list(itertools.combinations(range(5), 2))


def s5_table():
    nxt = np.zeros((120, 10), dtype=np.int64)
    for s, arr in enumerate(PERMS):
        for t, (i, j) in enumerate(SWAPS):
            a = list(arr)
            a[i], a[j] = a[j], a[i]
            nxt[s, t] = PERM_ID[tuple(a)]
    return nxt


class Task:
    def __init__(self, name, device):
        self.name = name
        self.device = device
        if name == "s5":
            self.vocab, self.n_out = 10, 120
            self.nxt = torch.tensor(s5_table(), device=device)
            self.start = PERM_ID[tuple(range(5))]
        elif name == "mod10":
            self.vocab, self.n_out = 10, 10
        else:
            raise ValueError(name)

    def sample(self, B, T, gen):
        x = torch.randint(0, 10, (B, T), generator=gen, device=self.device)
        if self.name == "mod10":
            return x, x.cumsum(1) % 10
        y = torch.empty_like(x)
        s = torch.full((B,), self.start, device=self.device, dtype=torch.long)
        for t in range(T):
            s = self.nxt[s, x[:, t]]
            y[:, t] = s
        return x, y


MODELS = {
    "tf_L2": dict(n_layers=2, use_gru=False),
    "tf_L4": dict(n_layers=4, use_gru=False),
    "tf_L8": dict(n_layers=8, use_gru=False),
    "gru": dict(n_layers=4, use_gru=True),
    "hyb_joint": dict(n_layers=4, use_gru=True),
    "hyb_dat": dict(n_layers=4, use_gru=True),
    "hyb": dict(n_layers=4, use_gru=True),
}


def attn_schedule(model_name, step, steps, dat_frac, attn_off_p=0.0, seed=0):
    if model_name == "gru":
        return False
    if model_name in ("hyb_dat", "hyb") and step < int(dat_frac * steps):
        return False
    if model_name == "hyb" and attn_off_p > 0:
        return random.Random(seed * 1_000_003 + step).random() >= attn_off_p
    return True


@torch.no_grad()
def evaluate(model, task, attn_on, eval_len, n_seqs, bs, zero_state=False):
    model.eval()
    gen = torch.Generator(device=task.device).manual_seed(12345)
    correct = torch.zeros(eval_len, device=task.device)
    for _ in range(n_seqs // bs):
        x, y = task.sample(bs, eval_len, gen)
        logits = model(x, attn_on=attn_on, zero_state=zero_state)
        correct += (logits.argmax(-1) == y).float().sum(0)
    model.train()
    return (correct / (n_seqs // bs * bs)).cpu().numpy()


def bins_summary(acc, edges):
    out, lo = {}, 0
    for hi in edges:
        if hi > len(acc):
            break
        out[f"{lo + 1}-{hi}"] = float(acc[lo:hi].mean())
        lo = hi
    return out


def linear_probe(model, task, train_len, eval_len, edges, device, steps=1500):
    """Probe GRU state s_t -> true label. Fit on train-length positions, test on all positions."""
    gen = torch.Generator(device=device).manual_seed(777)
    def states(x):
        return torch.cat([model(x[i:i + 128], attn_on=False, return_state=True)[1] for i in range(0, len(x), 128)])

    with torch.no_grad():
        model.eval()
        xs, ys = task.sample(4096, train_len, gen)
        s_tr = states(xs)
        xe, ye = task.sample(1024, eval_len, gen)
        s_ev = states(xe)
        model.train()
    X, Y = s_tr.reshape(-1, s_tr.size(-1)), ys.reshape(-1)
    mu, sd = X.mean(0), X.std(0) + 1e-5
    probe = torch.nn.Linear(X.size(1), task.n_out).to(device)
    opt = torch.optim.Adam(probe.parameters(), lr=3e-3)
    for _ in range(steps):
        idx = torch.randint(0, X.size(0), (4096,), device=device)
        loss = F.cross_entropy(probe((X[idx] - mu) / sd), Y[idx])
        opt.zero_grad()
        loss.backward()
        opt.step()
    with torch.no_grad():
        acc = (probe((s_ev - mu) / sd).argmax(-1) == ye).float().mean(0).cpu().numpy()
    return bins_summary(acc, edges)


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--task", required=True)
    p.add_argument("--model", required=True, choices=list(MODELS))
    p.add_argument("--seed", type=int, default=0)
    p.add_argument("--out", required=True)
    p.add_argument("--steps", type=int, default=40000)
    p.add_argument("--bs", type=int, default=256)
    p.add_argument("--train_len", type=int, default=32)
    p.add_argument("--eval_len", type=int, default=512)
    p.add_argument("--eval_seqs", type=int, default=1024)
    p.add_argument("--lr", type=float, default=1e-3)
    p.add_argument("--wd", type=float, default=0.01)
    p.add_argument("--warmup", type=int, default=1000)
    p.add_argument("--dat_frac", type=float, default=0.4)
    p.add_argument("--attn_off_p", type=float, default=0.0)
    p.add_argument("--aux", type=float, default=0.0)
    p.add_argument("--rewarm", type=int, default=0)
    p.add_argument("--d_state", type=int, default=None)
    p.add_argument("--tag", default="")
    p.add_argument("--d", type=int, default=128)
    p.add_argument("--log_every", type=int, default=1000)
    args = p.parse_args()

    run_dir = os.path.join(args.out, f"{args.task}_{args.model}{args.tag}_s{args.seed}")
    if os.path.exists(os.path.join(run_dir, "result.json")):
        print("exists, skipping", run_dir)
        return
    os.makedirs(run_dir, exist_ok=True)

    device = "cuda" if torch.cuda.is_available() else "cpu"
    torch.backends.cuda.matmul.allow_tf32 = True
    torch.backends.cudnn.allow_tf32 = True
    torch.manual_seed(args.seed)
    task = Task(args.task, device)
    d_state = args.d_state or args.d
    model = StateTransformer(task.vocab, task.n_out, d=args.d, d_state=d_state, **MODELS[args.model]).to(device)
    if args.aux > 0:
        model.aux_head = torch.nn.Linear(d_state, task.n_out).to(device)
    opt = torch.optim.AdamW(model.parameters(), lr=args.lr, weight_decay=args.wd, betas=(0.9, 0.98))

    switch = int(args.dat_frac * args.steps) if args.model in ("hyb_dat", "hyb") else 0

    def lr_at(step):
        if step < args.warmup:
            return args.lr * (step + 1) / args.warmup
        prog = (step - args.warmup) / max(1, args.steps - args.warmup)
        lr = args.lr * (0.1 + 0.9 * 0.5 * (1 + math.cos(math.pi * prog)))
        if args.rewarm and switch and step >= switch:
            lr *= min(1.0, (step - switch + 1) / args.rewarm)
        return lr

    gen = torch.Generator(device=device).manual_seed(1000 + args.seed)
    log, t0 = [], time.time()
    edges = [32, 64, 128, 256, 512]
    loss_ema, acc_ema = None, None
    for step in range(args.steps):
        for g in opt.param_groups:
            g["lr"] = lr_at(step)
        attn_on = attn_schedule(args.model, step, args.steps, args.dat_frac, args.attn_off_p, args.seed)
        x, y = task.sample(args.bs, args.train_len, gen)
        logits, s = model(x, attn_on=attn_on, return_state=True)
        loss = F.cross_entropy(logits.reshape(-1, task.n_out), y.reshape(-1))
        if args.aux > 0:
            loss = loss + args.aux * F.cross_entropy(model.aux_head(s).reshape(-1, task.n_out), y.reshape(-1))
        opt.zero_grad(set_to_none=True)
        loss.backward()
        gnorm = torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
        opt.step()
        acc = (logits.argmax(-1) == y).float().mean().item()
        loss_ema = loss.item() if loss_ema is None else 0.98 * loss_ema + 0.02 * loss.item()
        acc_ema = acc if acc_ema is None else 0.98 * acc_ema + 0.02 * acc
        if (step + 1) % args.log_every == 0 or step == args.steps - 1:
            eval_attn = args.model != "gru" and step >= switch
            acc128 = evaluate(model, task, eval_attn, 128, 256, 128)
            rec = dict(step=step + 1, loss=loss_ema, train_acc=acc_ema, gnorm=float(gnorm),
                       attn_on=attn_on, acc_1_32=float(acc128[:32].mean()),
                       acc_33_128=float(acc128[32:].mean()), t=time.time() - t0)
            log.append(rec)
            print(json.dumps(rec), flush=True)

    torch.save(model.state_dict(), os.path.join(run_dir, "model.pt"))
    final_attn = args.model != "gru"
    acc = evaluate(model, task, final_attn, args.eval_len, args.eval_seqs, 128)
    result = dict(config=vars(args), params=n_params(model), train_time_s=time.time() - t0,
                  gpu=torch.cuda.get_device_name() if device == "cuda" else "cpu",
                  bins=bins_summary(acc, edges), per_pos_acc=acc.tolist(), log=log)
    if MODELS[args.model]["use_gru"]:
        acc0 = evaluate(model, task, final_attn, args.eval_len, args.eval_seqs, 128, zero_state=True)
        result["bins_zero_state"] = bins_summary(acc0, edges)
        result["probe_bins"] = linear_probe(model, task, args.train_len, args.eval_len, edges, device)
    with open(os.path.join(run_dir, "result.json.tmp"), "w") as f:
        json.dump(result, f)
    os.replace(os.path.join(run_dir, "result.json.tmp"), os.path.join(run_dir, "result.json"))
    print("FINAL", json.dumps({k: result[k] for k in result if k in ("bins", "bins_zero_state", "probe_bins", "params")}))


if __name__ == "__main__":
    main()
