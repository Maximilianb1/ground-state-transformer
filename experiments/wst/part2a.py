"""Part 2A: does the GRU side-state hurt plain language modeling? TinyStories from scratch.

Models (same transformer, d=384, L=6, RoPE, tied embeddings):
  tf         plain transformer
  hyb_joint  + GRU side-state, joint from step 0
  hyb_dat    + GRU side-state, attention off for the first dat_frac of steps
  hyb        + GRU side-state, recipe set by flags (--dat_frac, --attn_off_p, --aux, --rewarm; see part1.py)
             --aux here = next-token loss from the GRU state alone (linear map to d, tied output embedding)
Reports validation loss/perplexity, step time, and (hybrids) val loss with the state zeroed.
Checkpoints every ckpt_every steps and resumes after preemption.
"""
import argparse
import json
import math
import os
import random
import time

import numpy as np
import torch
import torch.nn.functional as F

from models import StateTransformer, n_params

VOCAB = 50257
MODELS = {"tf": False, "hyb_joint": True, "hyb_dat": True, "hyb": True}


def get_batch(data, B, T, gen, device):
    ix = torch.randint(0, len(data) - T - 1, (B,), generator=gen)
    x = np.stack([data[i:i + T + 1] for i in ix.tolist()]).astype(np.int64)
    x = torch.from_numpy(x).to(device, non_blocking=True)
    return x[:, :-1], x[:, 1:]


@torch.no_grad()
def eval_loss(model, data, T, n_windows, bs, device, dtype, attn_on=True, zero_state=False):
    model.eval()
    starts = np.linspace(0, len(data) - T - 2, n_windows).astype(np.int64)
    tot, n = 0.0, 0
    for i in range(0, n_windows, bs):
        x = np.stack([data[s:s + T + 1] for s in starts[i:i + bs]]).astype(np.int64)
        x = torch.from_numpy(x).to(device)
        with torch.autocast("cuda", dtype=dtype):
            logits = model(x[:, :-1], attn_on=attn_on, zero_state=zero_state)
        tot += F.cross_entropy(logits.float().reshape(-1, VOCAB), x[:, 1:].reshape(-1), reduction="sum").item()
        n += x[:, 1:].numel()
    model.train()
    return tot / n


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--model", required=True, choices=list(MODELS))
    p.add_argument("--seed", type=int, default=0)
    p.add_argument("--out", required=True)
    p.add_argument("--data", default=os.path.expanduser("~/wst/data"))
    p.add_argument("--steps", type=int, default=9000)
    p.add_argument("--bs", type=int, default=64)
    p.add_argument("--micro", type=int, default=16)
    p.add_argument("--T", type=int, default=512)
    p.add_argument("--lr", type=float, default=1e-3)
    p.add_argument("--warmup", type=int, default=300)
    p.add_argument("--dat_frac", type=float, default=0.2)
    p.add_argument("--attn_off_p", type=float, default=0.0)
    p.add_argument("--aux", type=float, default=0.0)
    p.add_argument("--rewarm", type=int, default=0)
    p.add_argument("--tag", default="")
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
    assert torch.cuda.is_available()
    dtype = torch.bfloat16 if torch.cuda.get_device_capability()[0] >= 8 else torch.float16
    torch.backends.cuda.matmul.allow_tf32 = True
    torch.backends.cudnn.allow_tf32 = True
    torch.manual_seed(args.seed)

    train = np.memmap(os.path.join(args.data, "tinystories_train.bin"), dtype=np.uint16, mode="r")
    val = np.memmap(os.path.join(args.data, "tinystories_val.bin"), dtype=np.uint16, mode="r")

    model = StateTransformer(VOCAB, VOCAB, d=args.d, n_layers=args.layers, n_heads=args.heads,
                             use_gru=MODELS[args.model], d_state=args.d).to(device)
    model.head.weight = model.emb.weight
    torch.nn.init.normal_(model.emb.weight, std=0.02)
    if args.aux > 0:
        model.aux_head = torch.nn.Linear(args.d, args.d).to(device)
    decay = [p_ for n_, p_ in model.named_parameters() if p_.dim() >= 2]
    no_decay = [p_ for n_, p_ in model.named_parameters() if p_.dim() < 2]
    opt = torch.optim.AdamW([{"params": decay, "weight_decay": 0.1}, {"params": no_decay, "weight_decay": 0.0}],
                            lr=args.lr, betas=(0.9, 0.95))
    scaler = torch.amp.GradScaler(enabled=dtype == torch.float16)
    gen = torch.Generator().manual_seed(1000 + args.seed)

    start, log, train_time = 0, [], 0.0
    ckpt_path = os.path.join(run_dir, "ckpt.pt")
    if os.path.exists(ckpt_path):
        ck = torch.load(ckpt_path, map_location=device, weights_only=False)
        model.load_state_dict(ck["model"])
        opt.load_state_dict(ck["opt"])
        if ck.get("dtype") == str(dtype):
            scaler.load_state_dict(ck["scaler"])
        gen.set_state(ck["gen"].cpu())
        start, log, train_time = ck["step"], ck["log"], ck["train_time"]
        print("resumed at step", start, flush=True)

    switch = int(args.dat_frac * args.steps) if args.model in ("hyb_dat", "hyb") else 0

    def lr_at(step):
        if step < args.warmup:
            return args.lr * (step + 1) / args.warmup
        prog = (step - args.warmup) / max(1, args.steps - args.warmup)
        lr = args.lr * (0.1 + 0.9 * 0.5 * (1 + math.cos(math.pi * prog)))
        if args.rewarm and switch and step >= switch:
            lr *= min(1.0, (step - switch + 1) / args.rewarm)
        return lr

    accum = args.bs // args.micro
    loss_ema = None
    for step in range(start, args.steps):
        t0 = time.time()
        attn_on = step >= switch
        if attn_on and args.model == "hyb" and args.attn_off_p > 0:
            attn_on = random.Random(args.seed * 1_000_003 + step).random() >= args.attn_off_p
        for g in opt.param_groups:
            g["lr"] = lr_at(step)
        tot = 0.0
        for _ in range(accum):
            x, y = get_batch(train, args.micro, args.T, gen, device)
            with torch.autocast("cuda", dtype=dtype):
                logits, s = model(x, attn_on=attn_on, return_state=True)
            loss = F.cross_entropy(logits.float().reshape(-1, VOCAB), y.reshape(-1))
            if args.aux > 0:
                with torch.autocast("cuda", dtype=dtype):
                    aux_logits = model.aux_head(s) @ model.emb.weight.t()
                loss = loss + args.aux * F.cross_entropy(aux_logits.float().reshape(-1, VOCAB), y.reshape(-1))
            loss = loss / accum
            scaler.scale(loss).backward()
            tot += loss.item()
        scaler.unscale_(opt)
        gnorm = torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
        scaler.step(opt)
        scaler.update()
        opt.zero_grad(set_to_none=True)
        torch.cuda.synchronize()
        train_time += time.time() - t0
        loss_ema = tot if loss_ema is None else 0.98 * loss_ema + 0.02 * tot
        if (step + 1) % args.eval_every == 0 or step == args.steps - 1:
            vl = eval_loss(model, val, args.T, 256, args.micro, device, dtype, attn_on=step >= switch)
            rec = dict(step=step + 1, train_loss=loss_ema, val_loss=vl, val_ppl=math.exp(vl), gnorm=float(gnorm),
                       attn_on=attn_on, s_per_step=train_time / (step + 1 - 0), train_time=train_time)
            log.append(rec)
            print(json.dumps(rec), flush=True)
        if (step + 1) % args.ckpt_every == 0 or step + 1 == args.steps:
            torch.save(dict(model=model.state_dict(), opt=opt.state_dict(), scaler=scaler.state_dict(),
                            gen=gen.get_state(), step=step + 1, log=log, dtype=str(dtype), train_time=train_time), ckpt_path + ".tmp")
            os.replace(ckpt_path + ".tmp", ckpt_path)

    vl = eval_loss(model, val, args.T, 2048, args.micro, device, dtype)
    result = dict(config=vars(args), params=n_params(model), gpu=torch.cuda.get_device_name(),
                  dtype=str(dtype), val_loss=vl, val_ppl=math.exp(vl), train_time_s=train_time,
                  s_per_step=train_time / args.steps, log=log)
    if MODELS[args.model]:
        vl0 = eval_loss(model, val, args.T, 2048, args.micro, device, dtype, zero_state=True)
        result.update(val_loss_zero_state=vl0, val_ppl_zero_state=math.exp(vl0))
    with open(os.path.join(run_dir, "result.json.tmp"), "w") as f:
        json.dump(result, f)
    os.replace(os.path.join(run_dir, "result.json.tmp"), os.path.join(run_dir, "result.json"))
    if os.path.exists(ckpt_path):
        os.remove(ckpt_path)
    print("FINAL", json.dumps({k: v for k, v in result.items() if k != "log"}))


if __name__ == "__main__":
    main()
