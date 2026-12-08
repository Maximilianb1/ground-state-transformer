"""Download and tokenize (GPT-2 BPE) all Part 2 data into ~/wst/data.

data/tinystories_{train,val}.bin   uint16 tokens, stories separated by EOS (train capped at --ts_tokens)
data/wikitext_{train,test}.bin     uint16 tokens (wikitext-103-raw-v1)
data/lambada.jsonl                 {"text": ...} (LAMBADA OpenAI test)
data/hellaswag_val.jsonl           raw HellaSwag validation
GPT-2 small weights in the HF cache.
"""
import argparse
import json
import os
from multiprocessing import Pool

import numpy as np
import pyarrow.parquet as pq
from huggingface_hub import hf_hub_download, list_repo_files, snapshot_download
from transformers import GPT2TokenizerFast

TOK = None
EOS = 50256


def _init():
    global TOK
    TOK = GPT2TokenizerFast.from_pretrained("openai-community/gpt2")


def _encode(texts):
    out = []
    for ids in TOK(texts)["input_ids"]:
        out.extend(ids)
        out.append(EOS)
    return np.array(out, dtype=np.uint16)


def tokenize_docs(docs, path, max_tokens=None, procs=16, chunk=2000):
    batches = [docs[i:i + chunk] for i in range(0, len(docs), chunk)]
    total, parts = 0, []
    with Pool(procs, initializer=_init) as pool:
        for arr in pool.imap(_encode, batches):
            parts.append(arr)
            total += len(arr)
            if max_tokens and total >= max_tokens:
                break
    arr = np.concatenate(parts)
    if max_tokens:
        arr = arr[:max_tokens]
    arr.tofile(path)
    print(path, f"{len(arr) / 1e6:.1f}M tokens", flush=True)


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--out", default=os.path.expanduser("~/wst/data"))
    p.add_argument("--ts_tokens", type=int, default=400_000_000)
    p.add_argument("--wt_tokens", type=int, default=120_000_000)
    p.add_argument("--procs", type=int, default=16)
    args = p.parse_args()
    os.makedirs(args.out, exist_ok=True)

    snapshot_download("openai-community/gpt2", allow_patterns=["*.json", "*.safetensors", "*.txt"])
    print("gpt2 weights ok", flush=True)

    # HellaSwag + LAMBADA
    hs = os.path.join(args.out, "hellaswag_val.jsonl")
    if not os.path.exists(hs):
        rows = pq.read_table(hf_hub_download("Rowan/hellaswag", "data/validation-00000-of-00001.parquet",
                                             repo_type="dataset")).to_pylist()
        with open(hs, "w", encoding="utf-8") as fo:
            for r in rows:
                fo.write(json.dumps({"ctx": r["ctx"], "endings": r["endings"], "label": int(r["label"])}) + "\n")
        print("hellaswag", len(rows), flush=True)
    lam = os.path.join(args.out, "lambada.jsonl")
    if not os.path.exists(lam):
        src = hf_hub_download("EleutherAI/lambada_openai", "data/lambada_test_en.jsonl", repo_type="dataset")
        texts = [json.loads(l)["text"] for l in open(src, encoding="utf-8")]
        with open(lam, "w", encoding="utf-8") as fo:
            for t in texts:
                fo.write(json.dumps({"text": t}) + "\n")
        print("lambada", len(texts), flush=True)

    # WikiText-103
    if not os.path.exists(os.path.join(args.out, "wikitext_test.bin")):
        files = list_repo_files("Salesforce/wikitext", repo_type="dataset")
        wt = [x for x in files if x.startswith("wikitext-103-raw-v1/")]
        for split, cap in (("test", None), ("train", args.wt_tokens)):
            lines = []
            for f in sorted(x for x in wt if f"/{split}-" in x):
                lines += pq.read_table(hf_hub_download("Salesforce/wikitext", f, repo_type="dataset")).column("text").to_pylist()
            # group lines into articles (a new article starts with " = Title = ")
            docs, cur = [], []
            for line in lines:
                if line.startswith(" = ") and not line.startswith(" = = ") and cur:
                    docs.append("".join(cur))
                    cur = []
                cur.append(line)
            docs.append("".join(cur))
            tokenize_docs(docs, os.path.join(args.out, f"wikitext_{split}.bin"), cap, args.procs, chunk=50)

    # TinyStories V2 (GPT-4 generated)
    if not os.path.exists(os.path.join(args.out, "tinystories_train.bin")):
        for split, fname, cap in (("val", "TinyStoriesV2-GPT4-valid.txt", None),
                                  ("train", "TinyStoriesV2-GPT4-train.txt", args.ts_tokens)):
            src = hf_hub_download("roneneldan/TinyStories", fname, repo_type="dataset")
            with open(src, encoding="utf-8") as f:
                docs = [d.strip() for d in f.read().split("<|endoftext|>") if d.strip()]
            print(split, len(docs), "stories", flush=True)
            tokenize_docs(docs, os.path.join(args.out, f"tinystories_{split}.bin"), cap, args.procs)
    print("ALL DONE", flush=True)


if __name__ == "__main__":
    main()
