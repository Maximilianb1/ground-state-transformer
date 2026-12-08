# Ground-State Transformer: code and results

A small GRU keeps a state and adds it to every token's embedding, below layer 1:
`s_t = GRU(s_{t-1}, x_t)`, `h_t = e_t + W s_t`. An auxiliary loss on `s_t` (training only) makes the state exact.

Start with [RESULTS.md](RESULTS.md) for the findings and [figures/sweep_summary.md](figures/sweep_summary.md) for every number.

## Code

| File | What it is |
|---|---|
| `models.py` | The model: RoPE transformer with an optional GRU state |
| `part1.py` | Test 1: cup swaps (S5) and running sum (mod 10), trained from scratch |
| `part2a.py` | Language modeling only (TinyStories), does the state hurt? |
| `part2b.py` | Test 2: the state added to pretrained GPT-2. `part2b_v1.py` is the first version, without the state loss |
| `part2c.py` | Test 3: one model trained on TinyStories and cups together |
| `eval_long.py`, `eval_long_2c.py` | Test saved models up to 2048 swaps (needs the weights) |
| `analyze_sweep.py`, `analyze_part1.py` | Build the tables and plots in `figures/` from `results/` |
| `prep_data.py` | Downloads and tokenizes the data for Part 2 |
| `sweeps/*.txt` | The exact commands of every run, by round |
| `*.sbatch` | Slurm jobs. They expect this folder at `~/wst` and a conda env named `adaptnn` |
| `dashboard/`, `make_dashboard_data.py`, `*.sh` | The live dashboard used while the runs were going |

## Which run is which slide

| Slide | Line or number | Run in `results/` |
|---|---|---|
| Test 1 | Transformer (8 layers) | `part1/s5_tf_L8_s*` |
| | Ours, naive training | `part1/s5_hyb_joint_s*` |
| | Ours + state loss | `sweep_p1/s5_hyb_aux1_s*` |
| | Ours + state loss + warm-up | `sweep_p1/s5_hyb_d10aux1_s*` |
| Test 2 | GPT-2 + our state | `part2b_v2/hyb_freeze_sp_s*` |
| | GPT-2, no state (3× longer) | `part2b_v2/ft_long_s*` |
| | Perplexity 19.6 | `part2b_v2/ft_s*` |
| Test 3 | Ground-State | `part2c/hyb_auxs5w3_s*` |
| | Transformer (best cup-loss weight) | `part2c/tf_s5w01_s*` |
| | Transformer, stories only | `part2a/tf_s*` |

Each run folder has a `result.json` (config, metrics, training log). `long_eval*.json` holds the 2048-swap test.
Model weights (4.3 GB) are not in the repo; they are on the IGUM cluster.

## Run it

```bash
pip install -r requirements.txt

# rebuild the tables from the raw results (no GPU needed)
python analyze_sweep.py results figures/sweep_summary.md

# train the best Test 1 model (one seed, GPU)
python part1.py --task s5 --model hyb --seed 0 --out results/my_runs --tag _d10aux1 --dat_frac 0.1 --aux 1

# data for Part 2
python prep_data.py
```
