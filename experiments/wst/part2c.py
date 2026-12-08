"""Part 2C: one model, both jobs. TinyStories LM + S5 cup-swap state tracking trained together from scratch.

Each step: an LM batch (next-token loss) + an S5 batch (len 32, per-position arrangement label, 120 classes).
S5 tokens are 10 reserved vocab ids; S5 labels come from a separate 120-way head on the final hidden state.
Models (same d=384, L=6 transformer as 2A):
  tf    plain transformer
  hyb   + GRU side-state; --dat_frac / --aux_lm / --aux_s5 / --rewarm
        aux_lm: next-token loss from s_t alone (tied embedding); aux_s5: arrangement loss from s_t alone.
Reports: TinyStories val ppl, S5 per-position accuracy up to eval_len (+ state zeroed for hybrids).
"""
import argparse
import json
import math
import os
import time

import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F

from models import StateTransformer, n_params, rope_cache
from part1 import Task, bins_summary
from part2a import VOCAB, eval_loss, get_batch

S5_BASE = 50200  # 10 rarely used token ids carry the S5 swap tokens


def forward_hidden(model, x, attn_on=True, zero_state=False):
    h = model.emb(x)
    s = None
    if model.use_gru:
        s, _ = model.gru(h)
        if zero_state:
            s = torch.zeros_like(s)
        h = h + model.state_proj(s)
    cos, sin = rope_cache(x.size(1), model.head_dim, x.device)
    for blk in model.blocks:
        h = blk(h, cos, sin, attn_on)
    return model.ln_f(h), s


@torch.no_grad()
def s5_eval(model, task, eval_len, n_seqs, dtype, zero_state=False, bs=64):
    model.eval()
    gen = torch.Generator(device="cuda").manual_seed(12345)
    correct = torch.zeros(eval_len, device="cuda")
    for _ in range(n_seqs // bs):
        x, y = task.sample(bs, eval_len, gen)
        with torch.autocast("cuda", dtype=dtype):
            h, _ = forward_hidden(model, x + S5_BASE, zero_state=zero_state)
            pred = model.s5_head(h).argmax(-1)
        correct += (pred == y).float().sum(0)
    model.train()
    return (correct / (n_seqs // bs * bs)).cpu().numpy()


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--model", required=True, choices=["tf", "hyb"])
    p.add_argument("--seed", type=int, default=0)
    p.add_argument("--out", required=True)
    p.add_argument("--tag", default="")
    p.add_argument("--data", default=os.path.expanduser("~/wst/data"))
    p.add_argument("--steps", type=int, default=9000)
    p.add_argument("--bs", type=int, default=64)
    p.add_argument("--micro", type=int, default=16)
    p.add_argument("--T", type=int, default=512)
    p.add_argument("--s5_bs", type=int, default=128)
    p.add_argument("--s5_len", type=int, default=32)
    p.add_argument("--s5_w", type=float, default=1.0)
    p.add_argument("--eval_len", type=int, default=512)
    p.add_argument("--lr", type=float, default=1e-3)
    p.add_argument("--warmup", type=int, default=300)
    p.add_argument("--dat_frac", type=float, default=0.0)
    p.add_argument("--aux_lm", type=float, default=0.0)
    p.add_argument("--aux_s5", type=float, default=0.0)
    p.add_argument("--rewarm", type=int, default=0)
    p.add_argument("--d", type=int, default=384)
    p.add_argument("--layers", type=int, default=6)
    p.add_argument("--heads", type=int, default=6)
    p.add_argument("--eval_every", type=int, default=500)
    p.add_argument("--ckpt_every", type=int, default=250)
    args = p.parse_args()

    run_dir = os.path.join(args.out, f"{args.model}{args.tag}_s{args.seed}")
    if os.path.exists(os.path.join(run_dir, "result.json")):
        print("exists, skipping", run_dir)
        return
    os.makedirs(run_dir, exist_ok=True)
    device = "cuda"
    dtype = torch.bfloat16 if torch.cuda.get_device_capability()[0] >= 8 else torch.float16
    torch.backends.cuda.matmul.allow_tf32 = True
    torch.manual_seed(args.seed)

    train = np.memmap(os.path.join(args.data, "tinystories_train.bin"), dtype=np.uint16, mode="r")
    val = np.memmap(os.path.join(args.data, "tinystories_val.bin"), dtype=np.uint16, mode="r")
    task = Task("s5", device)
    use_gru = args.model == "hyb"
    model = StateTransformer(VOCAB, VOCAB, d=args.d, n_layers=args.layers, n_heads=args.heads,
                             use_gru=use_gru, d_state=args.d).to(device)
    model.head.weight = model.emb.weight
    nn.init.normal_(model.emb.weight, std=0.02)
    model.s5_head = nn.Linear(args.d, 120).to(device)
    if args.aux_lm > 0:
        model.aux_lm_head = nn.Linear(args.d, args.d).to(device)
    if args.aux_s5 > 0:
        model.aux_s5_head = nn.Linear(args.d, 120).to(device)
    decay = [p_ for p_ in model.parameters() if p_.dim() >= 2]
    no_decay = [p_ for p_ in model.parameters() if p_.dim() < 2]
    opt = torch.optim.AdamW([{"params": decay, "weight_decay": 0.1}, {"params": no_decay, "weight_decay": 0.0}],
                            lr=args.lr, betas=(0.9, 0.95))
    scaler = torch.amp.GradScaler(enabled=dtype == torch.float16)
    gen = torch.Generator().manual_seed(1000 + args.seed)
    s5_gen = torch.Generator(device=device).manual_seed(3000 + args.seed)

    start, log, train_time = 0, [], 0.0
    ckpt_path = os.path.join(run_dir, "ckpt.pt")
    if os.path.exists(ckpt_path):
        ck = torch.load(ckpt_path, map_location=device, weights_only=False)
        model.load_state_dict(ck["model"])
        opt.load_state_dict(ck["opt"])
        if ck.get("dtype") == str(dtype):
            scaler.load_state_dict(ck["scaler"])
        gen.set_state(ck["gen"].cpu())
        s5_gen.set_state(ck["s5_gen"].cpu())
        start, log, train_time = ck["step"], ck["log"], ck["train_time"]
        print("resumed at step", start, flush=True)

    switch = int(args.dat_frac * args.steps) if use_gru else 0

    def lr_at(step):
        if step < args.warmup:
            return args.lr * (step + 1) / args.warmup
        prog = (step - args.warmup) / max(1, args.steps - args.warmup)
        lr = args.lr * (0.1 + 0.9 * 0.5 * (1 + math.cos(math.pi * prog)))
        if args.rewarm and switch and step >= switch:
            lr *= min(1.0, (step - switch + 1) / args.rewarm)
        return lr

    accum = args.bs // args.micro
    ema = {}
    for step in range(start, args.steps):
        t0 = time.time()
        attn_on = step >= switch
        for g in opt.param_groups:
            g["lr"] = lr_at(step)
        lm_tot = 0.0
        for _ in range(accum):
            x, y = get_batch(train, args.micro, args.T, gen, device)
            with torch.autocast("cuda", dtype=dtype):
                h, s = forward_hidden(model, x, attn_on)
                logits = model.head(h)
            loss = F.cross_entropy(logits.float().reshape(-1, VOCAB), y.reshape(-1))
            lm_tot += loss.item() / accum
            if args.aux_lm > 0:
                with torch.autocast("cuda", dtype=dtype):
                    aux_logits = model.aux_lm_head(s) @ model.emb.weight.t()
                loss = loss + args.aux_lm * F.cross_entropy(aux_logits.float().reshape(-1, VOCAB), y.reshape(-1))
            scaler.scale(loss / accum).backward()
        xs, ys = task.sample(args.s5_bs, args.s5_len, s5_gen)
        with torch.autocast("cuda", dtype=dtype):
            h, s = forward_hidden(model, xs + S5_BASE, attn_on)
            s5_logits = model.s5_head(h)
        s5_loss = F.cross_entropy(s5_logits.float().reshape(-1, 120), ys.reshape(-1))
        loss = args.s5_w * s5_loss
        if args.aux_s5 > 0:
            with torch.autocast("cuda", dtype=dtype):
                a = model.aux_s5_head(s)
            loss = loss + args.aux_s5 * F.cross_entropy(a.float().reshape(-1, 120), ys.reshape(-1))
        scaler.scale(loss).backward()
        scaler.unscale_(opt)
        gnorm = torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
        scaler.step(opt)
        scaler.update()
        opt.zero_grad(set_to_none=True)
        torch.cuda.synchronize()
        train_time += time.time() - t0
        for k, v in (("lm", lm_tot), ("s5", s5_loss.item())):
            ema[k] = v if k not in ema else 0.98 * ema[k] + 0.02 * v
        if (step + 1) % args.eval_every == 0 or step == args.steps - 1:
            vl = eval_loss(model, val, args.T, 256, args.micro, device, dtype, attn_on=attn_on)
            acc = s5_eval(model, task, 128, 256, dtype) if attn_on else None
            rec = dict(step=step + 1, lm_loss=ema["lm"], s5_loss=ema["s5"], val_ppl=math.exp(vl), attn_on=attn_on,
                       s5_1_32=float(acc[:32].mean()) if acc is not None else None,
                       s5_33_128=float(acc[32:].mean()) if acc is not None else None,
                       gnorm=float(gnorm), s_per_step=train_time / (step + 1))
            log.append(rec)
            print(json.dumps(rec), flush=True)
        if (step + 1) % args.ckpt_every == 0 or step + 1 == args.steps:
            torch.save(dict(model=model.state_dict(), opt=opt.state_dict(), scaler=scaler.state_dict(),
                            gen=gen.get_state(), s5_gen=s5_gen.get_state(), step=step + 1, log=log,
                            dtype=str(dtype), train_time=train_time), ckpt_path + ".tmp")
            os.replace(ckpt_path + ".tmp", ckpt_path)

    edges = [32, 64, 128, 256, 512]
    vl = eval_loss(model, val, args.T, 2048, args.micro, device, dtype)
    acc = s5_eval(model, task, args.eval_len, 512, dtype)
    result = dict(config=vars(args), params=n_params(model), gpu=torch.cuda.get_device_name(), dtype=str(dtype),
                  val_loss=vl, val_ppl=math.exp(vl), s5_bins=bins_summary(acc, edges), s5_per_pos=acc.tolist(),
                  train_time_s=train_time, s_per_step=train_time / args.steps, log=log)
    if use_gru:
        vl0 = eval_loss(model, val, args.T, 2048, args.micro, device, dtype, zero_state=True)
        result.update(val_ppl_zero_state=math.exp(vl0),
                      s5_bins_zero_state=bins_summary(s5_eval(model, task, args.eval_len, 512, dtype, zero_state=True), edges))
    with open(os.path.join(run_dir, "result.json.tmp"), "w") as f:
        json.dump(result, f)
    os.replace(os.path.join(run_dir, "result.json.tmp"), os.path.join(run_dir, "result.json"))
    torch.save(model.state_dict(), os.path.join(run_dir, "model.pt"))
    os.remove(ckpt_path)
    print("FINAL", json.dumps({k: v for k, v in result.items() if k not in ("log", "s5_per_pos")}))


if __name__ == "__main__":
    main()
