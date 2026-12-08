# Ground-State Transformer — experiment results (IGUM, Dec 3–4 2026)

Earlier name: World-State Transformer (hence `wst`).

Full tables, regenerated from `results/`: `figures/sweep_summary.md` (`python analyze_sweep.py results figures/sweep_summary.md`).
Recipe names: `dXX` = attention off for the first XX% of steps (DAT); `auxW` = auxiliary loss of weight W from a
linear head that reads the GRU state s_t alone and predicts the model's own training target; `pXX` = attention randomly
off on XX% of steps; `rw` = LR re-warm after the switch.

## Headline (status Dec 4 15:50: rounds 1–7 complete, queue empty)

**Best recipe so far: hybrid + auxiliary state loss (`aux`).**
- **Part 1 S5:** `d10aux1` gets 1.000 at every length up to 512 on 6 seeds; `d05aux1` and `d40aux1` also get 1.000 (3 seeds). `aux1` with no DAT gets 0.916 (6 seeds).
  - Plain DAT 0.4 gets 0.595, GRU-only 0.543, and joint without aux 0.010. Transformers are at chance past 64.
  - **At 2048 (64× train length):** the DAT + aux1 recipes stay at 1.000.
- **Part 2C, one model trained on TinyStories + S5:** hybrid + aux S5 ×3 gets ppl 3.720 ± 0.003 and S5 0.999 at 257–512 (4 seeds).
  - It holds at 2048 positions (64× the training length): 0.994 for ×3 and 0.9997 for ×10.
  - **Perplexity is a tie, not a win.**
    - A transformer can match it (S5 loss ×0.03 gives ppl 3.715), but then it no longer learns S5 even at length 32 (0.79).
    - The best transformer that still learns S5 at length 32 (×0.1) gets ppl 3.767, and is at chance past 32.
    - So at matched perplexity, only the hybrid tracks state beyond the training length.
  - Re-weighting the main S5 loss (×0.1–×3) never produces length generalization in either the transformer or the joint hybrid. The state loss is the active ingredient.
- **Part 2B GPT-2 retrofit (train 1–16 swaps, test to 128, 2 seeds each):** every hybrid with aux gets exact ≥0.94 up to 64 swaps.
  - `hyb_freeze_sp` (state pretrain, then GPT-2 unfrozen after the GRU) gets 1.000 at every length, with the best WikiText perplexity at 18.43.
  - With the state zeroed, exact drops to about 0.01.
  - **Control (ft+aux, same 6000 steps):** 0.87 at 8 swaps but 0.06 at 16, inside the training range, so it has not fitted the task yet.
  - **Control trained 3× longer (18k steps, 2 seeds):** 1.000 at 8 swaps, 0.950 at 16, 0.009 at 32, 0.001 at 128.
    - It fits the training range and fails beyond it. This is the clean length-generalization failure.
    - It costs general ability: WikiText 23.25 and LAMBADA 0.251.
  - **General ability:** WikiText 18.4–18.8 vs 19.6 for the 6000-step control (GPT-2 zero-shot: 29.8). LAMBADA and HellaSwag are within about 0.01 of the control and base; the differences are at seed-noise level.
  - **Where long lengths fail:** `hyb_joint_sp` has state accuracy 0.998 at 128 but exact only 0.617. When it fails, the state is correct and GPT-2's reading of it is what breaks.

## Why aux works (interpretation, being tested)
- **Joint without aux collapses** (0.010). The GRU is used, but its code only works up to the training length: zeroing the state drops accuracy at 1–32 from 1.00 to 0.02–0.05, and a probe reads the arrangement from the state at only 0.11–0.77 there.
- **No shortcut is not enough.** GRU-only has no attention shortcut and still reaches only 0.54 at 257–512 (probe 0.51). So aux is not just "a gradient that bypasses attention".
- **Round 3 answers it (S5, 3 seeds, 257–512):** GRU-only + aux1 gets 1.000, and GRU-only with d_state 256 and no aux gets 1.000.
  - So the 128-dim GRU trained end-to-end finds a code that drifts at long lengths.
  - Either a direct state loss or more state width makes it exact. Aux works by shaping the code, not by bypassing attention.
- **Aux weight matters for the read-out.** At aux 0.1 and 0.3 the probe is still 1.000, but end-to-end accuracy is 0.54 and 0.71.
  - The state is exact, yet with a weak aux the transformer partly ignores it. DAT 10% + aux 0.3 recovers to 0.98.
- **Long eval to 2048 (64× train length):** these all stay at 1.000 on S5:
  - `d05aux1`, `d10aux1`, `d40aux1`
  - `d40ds256` (0.999)
  - Joint `aux1` gets 0.93 there; DAT 0.4 without aux gets 0.22.

## Part 1 – synthetic state tracking (train length 32, test to 512; mean over 3 seeds)
See the `figures/sweep_summary.md` Part 1 tables. Key S5 accuracy at 257–512:

| recipe | 257–512 |
|---|---|
| d10aux1 (6 seeds) | 1.000 |
| aux1 (6 seeds) | 0.916 |
| DAT 0.4 | 0.595 |
| GRU only | 0.543 |
| p25 | 0.48 |
| d05 / d10 / d20 | 0.39–0.44 |
| joint | 0.010 |
| tf L2/L4/L8 | chance (0.008) |

- **Shorter DAT is worse than 0.4 without aux.** The GRU needs a long attention-free phase unless aux supervises it directly.
- **mod10 is seed-bimodal for the no-aux recipes.** DAT 0.05–0.2 is better than 0.4 on average.

## Part 2A – TinyStories LM from scratch (d=384, L=6, 9000 steps, 2 seeds)

| model | val ppl |
|---|---|
| hybrid joint | 3.636 |
| hybrid DAT 5% + re-warm | 3.661 |
| hybrid joint + aux 0.3 | 3.681 |
| hybrid DAT 20% + extra steps | 3.683 |
| transformer | 3.686 |
| hybrid DAT 10% + re-warm | 3.696 |
| hybrid attn-drop 20% | 3.785 |
| hybrid DAT 20% | 3.799 |

- **Joint hybrid:** about 5–10% slower per step, with 3.4% more parameters. Its gain over the transformer (0.05 ppl) is small.
- **DAT 0.2:** the deficit equals the attention steps lost. Giving those steps back (extra steps) closes it.

## Part 2C – one model, LM + S5 together (rounds 2–7)

TinyStories and S5 are trained together from scratch. Mean over seeds; S5 is trained at length 32.

| model | n | val ppl | S5 33–64 | S5 257–512 | ppl, state zeroed |
|---|---|---|---|---|---|
| **hybrid + aux S5 ×10** | 2 | **3.703** | 1.000 | **1.000** | 20.1 |
| **hybrid + aux S5 ×3** | 4 | **3.720** | 1.000 | **0.999** | 19.5 |
| hybrid + aux S5 | 2 | 3.787 | 0.999 | 0.863 | 22.6 |
| hybrid, DAT 10% + aux S5 | 2 | 3.836 | 1.000 | 0.993 | 91 |
| hybrid, DAT 10% + aux S5 + aux LM 0.3 | 2 | 3.883 | 1.000 | 0.995 | 215 |
| hybrid + aux S5 + aux LM 0.3 | 2 | 3.945 | 0.873 | 0.685 ± 0.28 | 246 |
| hybrid joint | 2 | 4.041 | 0.260 | 0.008 | 40.5 |
| hybrid + aux LM only | 2 | 4.188 | 0.194 | 0.008 | 270 |
| transformer | 2 | 4.212 | 0.165 | 0.008 | – |
| transformer, S5 loss ×3 | 2 | 4.757 | 0.107 | 0.009 | – |
| transformer, S5 loss ×0.3 | 2 | 3.868 | 0.224 | 0.008 | – |
| transformer, S5 loss ×0.1 | 2 | 3.767 | 0.093 | 0.008 | – |
| transformer, S5 loss ×0.03 | 2 | 3.715 | 0.029 | 0.008 | – |
| hybrid joint, S5 loss ×3 | 2 | 4.629 | 0.194 | 0.009 | 48.1 |
| hybrid joint, S5 loss ×0.3 | 2 | 3.819 | 0.219 | 0.008 | 33.0 |

All controls fit S5 inside the training length (0.98–1.00 at 1–32), except transformer ×0.03 (0.79).

**S5 at 1025–2048 (64× train length), round 7:**

| model | 1025–2048 |
|---|---|
| hybrid + aux S5 ×10 | 0.9997 |
| hybrid + aux S5 ×3 | 0.994 |
| hybrid, DAT 10% + aux S5 + aux LM | 0.986 |
| hybrid, DAT 10% + aux S5 | 0.981 |
| hybrid + aux S5 ×1 | 0.563 |
| every transformer and joint hybrid without a state loss | chance (0.008) |

For reference, the 2A transformer trained on TinyStories alone (same config) gets ppl 3.686.

- **Against the best transformer that still learns S5 (×0.1), the hybrid with aux S5 ×3 is better on both jobs:** ppl 3.720 vs 3.767, and S5 0.999 vs chance at 257–512.
  - Lowering the S5 weight moves the transformer along a trade-off: ppl 4.76 → 4.21 → 3.87 → 3.77 for weights ×3, ×1, ×0.3, ×0.1.
  - Even the lightest of these never tracks S5 beyond length 32.
  - At ×0.03 the transformer reaches ppl 3.715, about the hybrid's, but it no longer fits S5 even at length 32 (0.79).
- **At equal S5 weight, the hybrid with aux S5 beats the transformer on both jobs.** With aux weight ≥3 it is 12% lower in perplexity and gets 1.000 on S5 at 257–512 (3 seeds), where the transformer is at chance. The gain saturates at weight 3; ×10 is about the same.
- **This is not yet "a better LM".** The hybrid's 3.70–3.72 is near the 3.686 of a transformer trained on TinyStories alone.
  - The supported claim is narrower: learning S5 costs the transformer about 0.5 ppl, and costs the hybrid with aux almost nothing.
- **Mechanism (from training logs, seed 0):** with aux ×3, the main S5 loss reaches 0.004 by step 2000. The transformer is still at 0.19 at step 4500, and the joint hybrid at 0.10.
  - Once S5 is solved early through the state, the rest of training goes to language. This is less interference, not a stronger LM.
- **Aux LM is not needed, and it is seed-unstable without DAT.** Seed 1 of hybrid + aux S5 + aux LM dropped to 0.41.
  - Adding DAT 10% stabilises it (0.995 on both seeds), but costs perplexity.
- **Is it just more weight on S5? No.** The joint hybrid with the main S5 loss at ×3 or ×0.3 stays at chance past 32, with ppl 4.63 and 3.82. So the gain comes from the loss on the state, not from loss weighting.
- **Round 7 (job 190150), done:**
  - 2048-position eval (table above)
  - transformer at ×0.03 (it matches the hybrid's perplexity by giving up S5)

## Caveats
- **Seeds:** 2B has 2 seeds per variant, and the cup eval uses n=500 (SE about 0.01 near 0.95). Part 1 winners have 6 seeds.
- **Parameters:** the hybrid has about 3% more parameters in 2A. The aux head is train-time only and is not used at inference.
- **Aux needs supervision:** it uses supervision on s_t, the same task labels as the main loss (no extra information) and, in LM, the next-token targets.
