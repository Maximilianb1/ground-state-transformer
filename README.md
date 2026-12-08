# The Topological Trouble With Transformers + the Ground-State Transformer

Paper presentation and our extension, by Maximilian Bershtman and Shir Ben Meir.
Transformers and LLMs (00480010), Technion, Winter 2026/27.

## What's here

| Folder | Contents |
|---|---|
| [presentation/](presentation/) | The slides: **`Topological_Trouble_presentation_v3.pptx`** (33 slides, speaker notes mark every `[click]`). `slide_text_v3.md` is the same text and notes to read without PowerPoint. Older versions are in `archive/` |
| [experiments/wst/](experiments/wst/) | All code and raw results. Start with its [README](experiments/wst/README.md), then [RESULTS.md](experiments/wst/RESULTS.md) |
| [paper/](paper/) | The paper (arXiv 2604.17121v5) |
| [docs/](docs/) | Our first one-page sketch of the idea, under its old name (World-State Transformer) |

Edit the v3 PowerPoint file directly. `build_deck.js` generated the first draft of it and doesn't include later manual edits.

## Our presentation
- **Paper:** *The Topological Trouble With Transformers* — Mozer, Siddiqui, Liu (Google DeepMind), arXiv:2604.17121v5 (Sep 2026)
- **File:** `paper/2604.17121v5.pdf`
- **Presenters:** Maximilian Bershtman & Shir Ben Meir
- **Date:** 14/12/2026
- **Length:** 20–30 minutes
- **Content:** the paper itself + proposed future directions

### Grading
| Component | Weight |
|---|---|
| Presentation of the paper | 70% |
| Presentation of future directions | 30% |

### Timeline
- 02/12/2026 — in-depth reading of the paper
- 03/12/2026 — meeting with Shir: discuss the paper, choose future directions, first draft of the slides
- 14/12/2026 — presentation

## Paper at a glance
Position paper. Claim: a feedforward (causal) transformer can only propagate an evolving state
s_t = f(s_{t-1}, x_t) *upward* through its layers, one or more layers per update, so state tracking is bounded by depth,
and deep-layer conclusions are unavailable to shallow layers at later tokens. CoT works around this by routing deep → shallow
through output tokens, but the authors call it wasteful for "micro-cognition". They argue for implicit recurrent dynamics instead.

Structure:
1. Intro — the brain as a dynamical system; RNNs vs. transformers (filter into a bottleneck vs. keep everything and retrieve later)
2. State tracking — number-guessing game failures, the "bank" polysemy flip-flop (Lepori et al. 2025), Fig. 1 (state climbs the stack), log-n depth results
3. Recurrent architectures — the three ordered axes (layers, input steps, autoregressive steps); looped / blockwise / fully recurrent / latent-thought / SSM unrollings (Figs. 4–7); **Table 1 taxonomy**: recurrence axis {depth, step, depth+step} × tokens per recurrence step {>1, =1, <1}; empty cells = open territory
4. Limitations & workarounds — linear SSMs no more expressive than transformers (Merrill et al. 2025); CoT does add expressivity; why transformers still work: state tracking → retrieval (lookback), log-depth shortcuts (parity), compositional state
5. Promising directions — enhanced SSMs (DeltaNet w/ negative eigenvalues, RWKV-7, PaTH, Gated DeltaNet hybrids); training objectives for feedforward models; coarse (sentence-level) recurrence; exploiting cross-layer representational alignment; efficient training of recurrence (feedforward pretrain → recurrent fine-tune, truncated BPTT, recurrent backprop)
6. Conclusion

## About the course
The Transformer is a deep learning architecture that efficiently represents time-series data. It underlies LLMs (BERT, ChatGPT),
speech recognition (wav2vec, HuBERT, Whisper) and vision (ViT). The course covers the concepts behind the Transformer, the key research
in the field (theoretical and practical), and applications in NLP, speech and vision. In the second part, students present selected papers.

### Topics
1. Introduction
2. RNN, sequence-to-sequence, and the attention mechanism
3. The Transformer's components
4. Transformers in NLP
5. Transformers in speech
6. Transformers in vision
7. Transformers in practice: fine-tuning and efficient implementations (Flash Networks; RWKV)
8. Linear RNNs and Mamba
9. RLHF and DPO
10. Prompts and the limitation of the alignment problem
11. Reasoning and chain-of-thought

### Meetings
- 13 meetings. The first 6–8 are lectures on the foundations of Transformers and LLMs.
- The remaining meetings are given by students: pairs present an assigned paper (or another paper with the lecturer's approval) for 20–30 minutes, including possible future directions.
- Discussions take place in all meetings — **attendance is mandatory**.

### Grade composition
- Presentation of an article: 70%
- Presentation of future directions: 30%
