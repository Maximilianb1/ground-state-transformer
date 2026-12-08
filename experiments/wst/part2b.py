"""Part 2B: retrofit a GRU side-state onto pretrained GPT-2 small.

s_t = GRU(s_{t-1}, wte(x_t)); GPT-2 input = wte(x_t) + W s_t (+ wpe inside GPT-2). W is zero-initialized,
so at step 0 the model is exactly GPT-2.

Fine-tune on a mix: WikiText-103 language modeling + a text cup-swap task
  "Cups: A B C D E. swap 1 3. swap 2 5. ... Answer: C E A D B"
trained with 1..train_swaps swaps, tested with up to 64 swaps.

Variants:
  gpt2_base    no training, eval only (reference)
  ft           fine-tune GPT-2 on the same mix, no GRU (control)
  hyb_joint    + GRU, everything trained jointly
  hyb_freeze   + GRU, GPT-2 frozen for the first freeze_frac of steps (DAT analogue for a pretrained model)
v2 (--aux > 0): dense state supervision through an auxiliary linear head (120 arrangements) at the "." that
ends every swap, never in the token stream. Hybrids read it off the GRU state s_t; ft reads it off GPT-2's last
hidden state (the matched control). gru_probe = GRU + aux head only, GPT-2 unused (gate: can the GRU track
the text task at all?).
Evals: WikiText-103 test perplexity, LAMBADA accuracy, HellaSwag acc_norm, cup-swap accuracy by length
(+ zeroed state for hybrids).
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
import torch.nn as nn
import torch.nn.functional as F
from transformers import GPT2LMHeadModel, GPT2TokenizerFast

EOS = 50256
LETTERS = "ABCDE"
PERM_ID = {p: i for i, p in enumerate(itertools.permutations(LETTERS))}


class GPT2WithState(nn.Module):
    def __init__(self, use_gru, d_state=256):
        super().__init__()
        self.gpt2 = GPT2LMHeadModel.from_pretrained("openai-community/gpt2", resid_pdrop=0.0, embd_pdrop=0.0, attn_pdrop=0.0)
        self.use_gru = use_gru
        if use_gru:
            d = self.gpt2.config.n_embd
            self.gru = nn.GRU(d, d_state, batch_first=True)
            self.state_proj = nn.Linear(d_state, d)
            nn.init.zeros_(self.state_proj.weight)
            nn.init.zeros_(self.state_proj.bias)

    def forward(self, ids, zero_state=False, return_feats=False, run_gpt2=True):
        e = self.gpt2.transformer.wte(ids)
        s = None
        if self.use_gru:
            s, _ = self.gru(e)
            if zero_state:
                s = torch.zeros_like(s)
            e = e + self.state_proj(s)
        if not run_gpt2:
            return None, s, None
        out = self.gpt2(inputs_embeds=e, use_cache=False, output_hidden_states=return_feats)
        if return_feats:
            return out.logits, s, out.hidden_states[-1]
        return out.logits


class CupTask:
    def __init__(self, tok):
        self.tok = tok
        self.letter_ids = [tok.encode(" " + c)[0] for c in LETTERS]

    def example(self, n_swaps, rng):
        """Encoded piece by piece (every piece starts with a space, so this equals encoding the whole string).
        aux: (position of the '.' ending swap k, arrangement id after k swaps)."""
        arr = list(LETTERS)
        prompt = self.tok.encode("Cups: A B C D E.")
        aux = []
        for _ in range(n_swaps):
            i, j = rng.sample(range(5), 2)
            arr[i], arr[j] = arr[j], arr[i]
            prompt += self.tok.encode(f" swap {i + 1} {j + 1}.")
            aux.append((len(prompt) - 1, PERM_ID[tuple(arr)]))
        prompt += self.tok.encode(" Answer:")
        answer = [self.letter_ids[LETTERS.index(c)] for c in arr]
        return prompt, answer, aux

    def batch(self, B, n_swaps_fn, rng, device):
        exs = [self.example(n_swaps_fn(), rng) for _ in range(B)]
        L = max(len(p) + 5 for p, _, _ in exs)
        x = torch.full((B, L), EOS, dtype=torch.long)
        tgt = torch.full((B, L), -100, dtype=torch.long)
        aux_tgt = torch.full((B, L), -100, dtype=torch.long)
        last_dot = torch.zeros(B, dtype=torch.long)
        for b, (pr, ans, aux) in enumerate(exs):
            seq = pr + ans
            x[b, :len(seq)] = torch.tensor(seq)
            # position k predicts token k+1: answer tokens sit at len(pr)..len(pr)+4
            tgt[b, len(pr) - 1:len(pr) + 4] = torch.tensor(ans)
            for pos, pid in aux:
                aux_tgt[b, pos] = pid
            last_dot[b] = aux[-1][0]
        return x.to(device), tgt.to(device), aux_tgt.to(device), last_dot.to(device)


def aux_feats(model, x, zero_state=False):
    """Returns (answer logits or None, features the aux head reads)."""
    if model.aux_from == "state":
        logits, s, _ = model(x, zero_state=zero_state, return_feats=True, run_gpt2=model.run_gpt2)
        return logits, s
    logits, _, h = model(x, zero_state=zero_state, return_feats=True)
    return logits, h


@torch.no_grad()
def cup_accuracy(model, task, n_swaps, n, device, dtype, zero_state=False, bs=10):
    """exact: all 5 answer letters right (chance 1/120). per_cup is NOT 0.2 at chance: teacher forcing lets the
    model rule out letters already given, so ~0.46 is chance. state: aux head's arrangement at the last swap."""
    model.eval()
    rng = random.Random(4242 + n_swaps)
    correct_all, correct_tok, correct_state = 0, 0, 0
    has_aux = hasattr(model, "aux_head")
    for _ in range(n // bs):
        x, tgt, aux_tgt, last_dot = task.batch(bs, lambda: n_swaps, rng, device)
        rows = torch.arange(bs, device=device)
        with torch.autocast("cuda", dtype=dtype):
            if has_aux:
                logits, f = aux_feats(model, x, zero_state)
                pred = model.aux_head(f[rows, last_dot]).argmax(-1)
                correct_state += (pred == aux_tgt[rows, last_dot]).sum().item()
            else:
                logits = model(x, zero_state=zero_state)
        if logits is not None:
            m = tgt != -100
            hit = (logits.argmax(-1) == tgt) & m
            correct_tok += hit.sum().item()
            correct_all += (hit.sum(1) == 5).sum().item()
    model.train()
    N = n // bs * bs
    res = dict(exact=correct_all / N, per_cup=correct_tok / (N * 5))
    if has_aux:
        res["state"] = correct_state / N
    return res


@torch.no_grad()
def wikitext_ppl(model, data, device, dtype, T=1024, bs=8, max_windows=None, zero_state=False):
    model.eval()
    n_win = (len(data) - 1) // T
    if max_windows:
        n_win = min(n_win, max_windows)
    tot, n = 0.0, 0
    for i in range(0, n_win, bs):
        idx = range(i, min(i + bs, n_win))
        x = torch.from_numpy(np.stack([data[k * T:k * T + T + 1] for k in idx]).astype(np.int64)).to(device)
        with torch.autocast("cuda", dtype=dtype):
            logits = model(x[:, :-1], zero_state=zero_state)
        tot += F.cross_entropy(logits.float().reshape(-1, logits.size(-1)), x[:, 1:].reshape(-1), reduction="sum").item()
        n += x[:, 1:].numel()
    model.train()
    return math.exp(tot / n)


@torch.no_grad()
def lambada_acc(model, tok, path, device, dtype, limit=None):
    model.eval()
    hits, total = 0, 0
    for k, line in enumerate(open(path, encoding="utf-8")):
        if limit and k >= limit:
            break
        text = json.loads(line)["text"]
        ctx, last = text.rsplit(" ", 1)
        c, t = tok.encode(ctx), tok.encode(" " + last)
        x = torch.tensor([c + t], device=device)
        with torch.autocast("cuda", dtype=dtype):
            logits = model(x)
        pred = logits[0, len(c) - 1:len(c) - 1 + len(t)].argmax(-1).tolist()
        hits += pred == t
        total += 1
    model.train()
    return hits / total


@torch.no_grad()
def hellaswag_acc(model, tok, path, device, dtype, limit=None):
    """acc_norm: pick the ending with the lowest mean per-token loss (the nanoGPT/llm.c protocol)."""
    model.eval()
    hits, total = 0, 0
    for k, line in enumerate(open(path, encoding="utf-8")):
        if limit and k >= limit:
            break
        ex = json.loads(line)
        c = tok.encode(ex["ctx"])
        ends = [tok.encode(" " + e) for e in ex["endings"]]
        L = max(len(c) + len(e) for e in ends)
        x = torch.full((4, L), EOS, dtype=torch.long)
        mask = torch.zeros((4, L), dtype=torch.bool)
        for i, e in enumerate(ends):
            x[i, :len(c) + len(e)] = torch.tensor(c + e)
            mask[i, len(c):len(c) + len(e)] = True
        x, mask = x.to(device), mask.to(device)
        with torch.autocast("cuda", dtype=dtype):
            logits = model(x)
        lp = F.cross_entropy(logits[:, :-1].float().transpose(1, 2), x[:, 1:], reduction="none")
        m = mask[:, 1:].float()
        score = (lp * m).sum(1) / m.sum(1)
        hits += int(score.argmin().item() == ex["label"])
        total += 1
    model.train()
    return hits / total


def run_evals(model, tok, task, args, device, dtype, wt_test):
    if args.model == "gru_probe":
        return dict(cups={n: cup_accuracy(model, task, n, 500, device, dtype) for n in args.eval_swaps})
    res = dict(wikitext_ppl=wikitext_ppl(model, wt_test, device, dtype),
               lambada=lambada_acc(model, tok, os.path.join(args.data, "lambada.jsonl"), device, dtype, args.eval_limit),
               hellaswag=hellaswag_acc(model, tok, os.path.join(args.data, "hellaswag_val.jsonl"), device, dtype, args.eval_limit),
               cups={n: cup_accuracy(model, task, n, 500, device, dtype) for n in args.eval_swaps})
    if getattr(model, "use_gru", False):
        res["cups_zero_state"] = {n: cup_accuracy(model, task, n, 500, device, dtype, zero_state=True)
                                  for n in args.eval_swaps}
        res["wikitext_ppl_zero_state"] = wikitext_ppl(model, wt_test, device, dtype, zero_state=True)
    return res


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--model", required=True, choices=["gpt2_base", "ft", "hyb_joint", "hyb_freeze", "gru_probe"])
    p.add_argument("--seed", type=int, default=0)
    p.add_argument("--out", required=True)
    p.add_argument("--data", default=os.path.expanduser("~/wst/data"))
    p.add_argument("--steps", type=int, default=3000)
    p.add_argument("--text_bs", type=int, default=16)
    p.add_argument("--text_micro", type=int, default=8)
    p.add_argument("--T", type=int, default=512)
    p.add_argument("--task_bs", type=int, default=32)
    p.add_argument("--train_swaps", type=int, default=16)
    p.add_argument("--eval_swaps", type=int, nargs="+", default=[8, 16, 32, 64, 128])
    p.add_argument("--aux", type=float, default=0.0)
    p.add_argument("--tag", default="")
    p.add_argument("--state_pretrain", type=int, default=0,
                   help="hybrids: first train GRU + aux head alone for this many steps (GPT-2 not run; cheap)")
    p.add_argument("--lr", type=float, default=1e-4)
    p.add_argument("--lr_state", type=float, default=1e-3)
    p.add_argument("--warmup", type=int, default=100)
    p.add_argument("--freeze_frac", type=float, default=0.3)
    p.add_argument("--d_state", type=int, default=256)
    p.add_argument("--eval_every", type=int, default=500)
    p.add_argument("--ckpt_every", type=int, default=250)
    p.add_argument("--eval_limit", type=int, default=None)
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
    torch.manual_seed(args.seed)

    tok = GPT2TokenizerFast.from_pretrained("openai-community/gpt2")
    task = CupTask(tok)
    wt_train = np.memmap(os.path.join(args.data, "wikitext_train.bin"), dtype=np.uint16, mode="r")
    wt_test = np.memmap(os.path.join(args.data, "wikitext_test.bin"), dtype=np.uint16, mode="r")
    use_gru = args.model.startswith("hyb") or args.model == "gru_probe"
    model = GPT2WithState(use_gru, args.d_state).to(device)
    model.run_gpt2 = args.model != "gru_probe"
    if args.model == "gru_probe":
        args.aux = max(args.aux, 1.0)
    if args.aux > 0:
        model.aux_from = "state" if use_gru else "hidden"
        model.aux_head = nn.Linear(args.d_state if use_gru else model.gpt2.config.n_embd, 120).to(device)

    if args.model == "gpt2_base":
        res = run_evals(model, tok, task, args, device, dtype, wt_test)
        with open(os.path.join(run_dir, "result.json"), "w") as f:
            json.dump(dict(config=vars(args), gpu=torch.cuda.get_device_name(), final=res), f)
        print("FINAL", json.dumps(res))
        return

    if args.model == "gru_probe":
        model.gpt2.requires_grad_(False)
    state_params = [p_ for n_, p_ in model.named_parameters() if not n_.startswith("gpt2.")]
    gpt_params = [p_ for n_, p_ in model.named_parameters() if n_.startswith("gpt2.") and args.model != "gru_probe"]
    groups = [{"params": gpt_params, "lr": args.lr, "base_lr": args.lr}]
    if state_params:
        groups.append({"params": state_params, "lr": args.lr_state, "base_lr": args.lr_state})
    opt = torch.optim.AdamW(groups, weight_decay=0.01, betas=(0.9, 0.95))
    scaler = torch.amp.GradScaler(enabled=dtype == torch.float16)
    gen = torch.Generator().manual_seed(1000 + args.seed)
    rng = random.Random(2000 + args.seed)

    start, log, train_time = 0, [], 0.0
    ckpt_path = os.path.join(run_dir, "ckpt.pt")
    if os.path.exists(ckpt_path):
        ck = torch.load(ckpt_path, map_location=device, weights_only=False)
        model.load_state_dict(ck["model"])
        opt.load_state_dict(ck["opt"])
        if ck.get("dtype") == str(dtype):
            scaler.load_state_dict(ck["scaler"])
        gen.set_state(ck["gen"].cpu())
        rng.setstate(ck["rng"])
        start, log, train_time = ck["step"], ck["log"], ck["train_time"]
        print("resumed at step", start, flush=True)

    if start == 0 and args.state_pretrain and use_gru:
        model.run_gpt2 = False
        pre_params = list(model.gru.parameters()) + list(model.aux_head.parameters())
        pre_opt = torch.optim.AdamW(pre_params, lr=args.lr_state, weight_decay=0.01, betas=(0.9, 0.95))
        for k in range(args.state_pretrain):
            for g in pre_opt.param_groups:
                g["lr"] = args.lr_state * min(1.0, (k + 1) / 100)
            x, _, aux_tgt, _ = task.batch(args.task_bs, lambda: rng.randint(1, args.train_swaps), rng, device)
            with torch.autocast("cuda", dtype=dtype):
                _, f = aux_feats(model, x)
                aux_logits = model.aux_head(f)
            loss = F.cross_entropy(aux_logits.float().reshape(-1, 120), aux_tgt.reshape(-1), ignore_index=-100)
            pre_opt.zero_grad(set_to_none=True)
            scaler.scale(loss).backward()
            scaler.unscale_(pre_opt)
            torch.nn.utils.clip_grad_norm_(pre_params, 1.0)
            scaler.step(pre_opt)
            scaler.update()
            if (k + 1) % 1000 == 0:
                print(json.dumps(dict(pretrain_step=k + 1, aux_loss=loss.item(),
                                      cups={n: cup_accuracy(model, task, n, 200, device, dtype)["state"] for n in (16, 64)})), flush=True)
        model.run_gpt2 = True
        log.append(dict(pretrain_cups={n: cup_accuracy(model, task, n, 500, device, dtype) for n in args.eval_swaps}))
        print(json.dumps(log[-1]), flush=True)

    def sched(step):
        if step < args.warmup:
            return (step + 1) / args.warmup
        prog = (step - args.warmup) / max(1, args.steps - args.warmup)
        return 0.1 + 0.9 * 0.5 * (1 + math.cos(math.pi * prog))

    accum = args.text_bs // args.text_micro
    unfreeze_step = int(args.freeze_frac * args.steps) if args.model == "hyb_freeze" else 0
    model.train()
    ema = {}
    for step in range(start, args.steps):
        t0 = time.time()
        frozen = args.model == "hyb_freeze" and step < int(args.freeze_frac * args.steps)
        for g in opt.param_groups:
            g["lr"] = g["base_lr"] * sched(step)
        if unfreeze_step and step >= unfreeze_step:  # re-warm GPT-2 after unfreezing (fresh Adam state)
            opt.param_groups[0]["lr"] *= min(1.0, (step - unfreeze_step + 1) / 100)
        for p_ in gpt_params:
            p_.requires_grad_(not frozen)
        text_loss = 0.0
        for _ in range(accum if model.run_gpt2 else 0):
            ix = torch.randint(0, len(wt_train) - args.T - 1, (args.text_micro,), generator=gen).tolist()
            x = torch.from_numpy(np.stack([wt_train[i:i + args.T + 1] for i in ix]).astype(np.int64)).to(device)
            with torch.autocast("cuda", dtype=dtype):
                logits = model(x[:, :-1])
            loss = F.cross_entropy(logits.float().reshape(-1, logits.size(-1)), x[:, 1:].reshape(-1)) / accum
            scaler.scale(loss).backward()
            text_loss += loss.item()
        x, tgt, aux_tgt, _ = task.batch(args.task_bs, lambda: rng.randint(1, args.train_swaps), rng, device)
        aux_loss = torch.zeros((), device=device)
        with torch.autocast("cuda", dtype=dtype):
            if args.aux > 0:
                logits, f = aux_feats(model, x)
                aux_logits = model.aux_head(f)
            else:
                logits = model(x)
        if args.aux > 0:
            aux_loss = F.cross_entropy(aux_logits.float().reshape(-1, 120), aux_tgt.reshape(-1), ignore_index=-100)
        task_loss = aux_loss * 0
        if logits is not None:
            task_loss = F.cross_entropy(logits.float().reshape(-1, logits.size(-1)), tgt.reshape(-1), ignore_index=-100)
        scaler.scale(task_loss + args.aux * aux_loss).backward()
        scaler.unscale_(opt)
        gnorm = torch.nn.utils.clip_grad_norm_([p_ for p_ in model.parameters() if p_.grad is not None], 1.0)
        scaler.step(opt)
        scaler.update()
        opt.zero_grad(set_to_none=True)
        torch.cuda.synchronize()
        train_time += time.time() - t0
        for k, v in (("text", text_loss), ("task", task_loss.item()), ("aux", aux_loss.item())):
            ema[k] = v if k not in ema else 0.98 * ema[k] + 0.02 * v
        if (step + 1) % args.eval_every == 0 and step + 1 < args.steps:
            rec = dict(step=step + 1, text_loss=ema["text"], task_loss=ema["task"], aux_loss=ema["aux"],
                       gnorm=float(gnorm), frozen=frozen,
                       wikitext_ppl_quick=wikitext_ppl(model, wt_test, device, dtype, max_windows=64) if model.run_gpt2 else None,
                       cups={n: cup_accuracy(model, task, n, 200, device, dtype) for n in args.eval_swaps},
                       s_per_step=train_time / (step + 1))
            log.append(rec)
            print(json.dumps(rec), flush=True)
        if (step + 1) % args.ckpt_every == 0 or step + 1 == args.steps:
            torch.save(dict(model=model.state_dict(), opt=opt.state_dict(), scaler=scaler.state_dict(),
                            gen=gen.get_state(), rng=rng.getstate(), step=step + 1, log=log, dtype=str(dtype),
                            train_time=train_time), ckpt_path + ".tmp")
            os.replace(ckpt_path + ".tmp", ckpt_path)

    res = run_evals(model, tok, task, args, device, dtype, wt_test)
    result = dict(config=vars(args), gpu=torch.cuda.get_device_name(), dtype=str(dtype),
                  train_time_s=train_time, s_per_step=train_time / args.steps, final=res, log=log)
    with open(os.path.join(run_dir, "result.json.tmp"), "w") as f:
        json.dump(result, f)
    os.replace(os.path.join(run_dir, "result.json.tmp"), os.path.join(run_dir, "result.json"))
    if os.path.exists(ckpt_path):
        os.remove(ckpt_path)
    print("FINAL", json.dumps(res))


if __name__ == "__main__":
    main()
