<!-- Slide number: 1 -->
TRANSFORMERS & LLMs · TECHNION · PAPER PRESENTATION

The Topological Trouble With Transformers

Mozer, Siddiqui & Liu · Google DeepMind · 2026

+ our extension: the World-State Transformer

Maximilian Bershtman & Shir Ben Meir  ·  14.12.2026

### Notes:
Hi everyone. We're presenting 'The Topological Trouble With Transformers' by Mozer, Siddiqui and Liu from Google DeepMind — a position paper about something transformers fundamentally struggle with, and how to fix it. In the last ten minutes we'll show our own extension: an experiment we ran to test one of the fixes the paper proposes. The picture on the right is the whole paper in one image — by the end of the 'why' section you'll know exactly what it means.

<!-- Slide number: 2 -->
The paper in one sentence
?
no layer left

Information only flows up.
So a changing state runs out of layers.

tokens →
2

### Notes:
The whole paper in one sentence. Inside a transformer, information only flows upward through the layers. If the model has to keep updating its picture of the situation, each update usually needs one more layer. [click] So that picture climbs up the stack, one layer per update, [click] until there are no layers left. That's the 'topological trouble'. We'll unpack every part of this picture in the next few minutes.

<!-- Slide number: 3 -->
Today
THE PAPER · ~20 MIN
OUR EXTENSION · ~10 MIN

1

2

3

4

5

6

7

The problem
Why it happens
Workarounds
Recurrence
Directions
Our idea
Our results
3

### Notes:
Our route: first what goes wrong, then why it happens, how today's models work around it, the paper's proposed fix — recurrence — and its research directions. Then our part: we built one of the proposed fixes and tested it. The strip at the top of every slide shows where we are. Let's start with what 'keeping track of state' means.

<!-- Slide number: 4 -->
THE PAPER
OUR EXTENSION
The problem
Why
Workarounds
Recurrence
Directions
Our idea
Our results
A simple puzzle: where is the ball?

start

To answer, you must keep updating where the ball is
1
2
3

swap 1 ↔ 2

swap 1 ↔ 3

4

### Notes:
Let's start with a toy puzzle. Three cups, and a ball under cup 2. [click] Swap cups 1 and 2 — the ball is now under cup 1. [click] Swap cups 1 and 3 — now it's under cup 3. [click] To answer 'where is the ball?', looking at the last swap isn't enough: you have to keep a running answer and update it with every swap. That running answer is what we call a state.

<!-- Slide number: 5 -->
THE PAPER
OUR EXTENSION
The problem
Why
Workarounds
Recurrence
Directions
Our idea
Our results
State tracking: a running summary, updated with every input

RNN
updates one running state
s0
s1
s2

cup 2
cup 1
cup 3

![preencoded.png](b1_204.jpg)

Transformer
re-reads the whole history
swap 1↔2
swap 1↔3

![preencoded.png](b2_208.jpg)
st = f( st−1 , xt )
What goes wrong when you only re-read?
5

### Notes:
That's state tracking: keep a compact running summary and update it with each new input. New state equals f of the old state and the new input. The paper opens with exactly this view: the brain, and the mind, as a dynamical system with a state that evolves over time. [click] A recurrent network does exactly this: it squeezes the past into one state and updates it step by step. [click] A transformer does the opposite: it keeps the entire history and looks things up when it needs to. Attention is very good at that. [click] But looking things up is not the same as keeping an evolving state. Here are two examples of what goes wrong.

<!-- Slide number: 6 -->
THE PAPER
OUR EXTENSION
The problem
Why
Workarounds
Recurrence
Directions
Our idea
Our results
Failure 1: a guessing game where the model contradicts itself
“Think of a number from 1 to 100. Answer only higher or lower.”
possible secret numbers
guess 60
“lower”
1–59

guess 41
“lower”
1–40

guess 70
“higher”

71–100?
No number fits all three answers
Example from the paper (Gemini 3).
6

### Notes:
First example from the paper. The model is asked to think of a number from 1 to 100 and answer only higher or lower. [click] Guess 60 — 'lower', so the number is 1 to 59. [click] Guess 41 — 'lower', so 1 to 40. [click] Guess 70 — 'higher'?! [click] No number satisfies all three answers. The model doesn't need a real secret number; it only needs to stay consistent — and that requires tracking the valid range. The paper also shows the 'thinking' version: it wrote 'I pick 42', and then answered 'lower' when the user guessed 42. So even writing the state down didn't make the model use it. A fair caveat from the paper: this example is from around 2020, and some newer models may have been trained specifically to avoid it.

<!-- Slide number: 7 -->
THE PAPER
OUR EXTENSION
The problem
Why
Workarounds
Recurrence
Directions
Our idea
Our results
Failure 2: the meaning of “bank” silently flips

User  Fred took the day off and grabbed his fishing pole. He drove to the bank. Boots or sandals?

![preencoded.png](b5_261.jpg)

![preencoded.png](b5_264.jpg)

Model  …not the best choice for fishing, especially at a river bank.
river
money

User  Is it likely that Fred will find an ATM at this bank?
No “oh wait, I misread”. It just switched.

Model  It is highly likely that Fred will find an ATM at the bank.
Example from the paper (Gemini 2.5 Flash), shortened.
7

### Notes:
Second example. [click] Fred took the day off with his fishing pole and drove to the bank — boots or sandals? [click] The model correctly reads 'river bank'. [click] Next question: is there an ATM at this bank? [click] 'Highly likely' — now it reads 'money bank'. [click] It flipped its interpretation without noticing — no 'oh wait, I misread'. The authors call this a failure to track the situation. Newer models make this specific mistake less often — Lepori et al. 2025 studied why it happens — but the paper argues the root cause is architectural. Let's see why.

<!-- Slide number: 8 -->
THE PAPER
OUR EXTENSION
The problem
Why
Workarounds
Recurrence
Directions
Our idea
Our results
Inside a transformer, information only flows up

Reads only the layer below

✗
Nothing flows back down

layers

All tokens in parallel

“Topology” = this wiring

tokens
8

### Notes:
This grid is the key picture of the paper, and we'll use it throughout the talk. Columns are tokens, rows are layers — bottom shallow, top deep. [click] The highlighted block reads only from the layer directly below — at its own token and earlier tokens. [click] And nothing ever flows back down: a deep result is never visible to shallow layers at later tokens. [click] And all tokens are processed in parallel — that's why training is so fast. [click] The paper's word 'topology' simply means this wiring diagram.

<!-- Slide number: 9 -->
THE PAPER
OUR EXTENSION
The problem
Why
Workarounds
Recurrence
Directions
Our idea
Our results
Each update climbs one layer, until none are left
s7 ?
no layer left
Each update needs the previous state → one layer higher

s6

s5

s4

So depth limits how many updates fit

s3

s2

s1

x1
x2
x3
x4
x5
x6
x7
9

### Notes:
Now put a running state into this grid. [click] s1 is the state after token 1. s2 depends on s1 and the new input — and since information only flows up, s2 has to sit at least one layer higher. [click] Each update climbs another layer. [click] So depth is a budget: how many dependent updates fit in one forward pass. [click] With 6 layers, by token 7 there's no layer left. Two caveats the paper makes: this holds for general updates — some problems have clever shortcuts, which we'll see in two slides; and even before running out, a state that sits deep is invisible to the shallow layers of later tokens. That second point is exactly what happens with 'bank'.

<!-- Slide number: 10 -->
THE PAPER
OUR EXTENSION
The problem
Why
Workarounds
Recurrence
Directions
Our idea
Our results
Back to “bank”: “river” is decided too deep to help

![preencoded.png](s_440.jpg)
“river” settles here — deep in the stack

1

1

3
below it, “bank” is still ambiguous

2
the answer is formed from shallow layers → “Yes” ✗

3

2
The paper's Fig. 3 (schematic, after Lepori et al. 2025). Columns = tokens, rows = layers.
10

### Notes:
Here is the paper's own figure for the bank example, based on Lepori et al. 2025, who probed Gemma-2 9B. Columns are tokens, rows are layers — the same grid. [click] At the 'bank' token, the river meaning is only settled deep in the stack. [click] Below that, 'bank' is still ambiguous between river and money. [click] When the model gets to 'ATM?', the answer is formed from the shallow layers — and those can't see the deep 'river' conclusion, because information never flows down. So the obvious association wins: money bank, ATM, 'yes'. Note the layer positions in the figure are a schematic, not exact measurements.

<!-- Slide number: 11 -->
THE PAPER
OUR EXTENSION
The problem
Why
Workarounds
Recurrence
Directions
Our idea
Our results
How transformers get around the limit

Look it up
Shortcuts
Split the state

![preencoded.png](b1_468.jpg)

![preencoded.png](b2_484.jpg)

![preencoded.png](b3_504.jpg)
re-read the history
combine in pairs, then pairs of pairs
track pieces separately

Fred → river
keys → Mary
car → home

1
0
1
1
0
0
1
0

But a shortcut must exist and be learned, and it often breaks on longer inputs (Liu et al. 2022)

![preencoded.png](b4_511.jpg)
11

### Notes:
If transformers are this limited, why do they work so well? The paper gives three ways they get around the limit. [click] One: turn state tracking into look-up — re-read the history instead of keeping a state. The classic 'latch' problem that motivated LSTMs is trivial for attention. [click] Two: shortcuts. Parity of n bits doesn't need a running state — combine pairs, then quads; log n layers suffice. More generally, about log n layers are enough for regular languages (Merrill & Sabharwal 2025) — but that's about what can be built, not what training finds. [click] Three: split the state — track each entity separately. [click] The catch: the shortcut has to exist, training has to find it — and learned shortcuts often break on inputs longer than those seen in training. That last point is from Liu et al. 2022, which the paper cites, and we'll see it very clearly in our own results.

<!-- Slide number: 12 -->
THE PAPER
OUR EXTENSION
The problem
Why
Workarounds
Recurrence
Directions
Our idea
Our results
Chain-of-thought: write the state out as words
word
word
word
word
Adds real power (proved)

![preencoded.png](b1_557.jpg)

This is why models “think”

![preencoded.png](b1_559.jpg)

Wasteful for small updates

![preencoded.png](b2_561.jpg)

Fills the context window

![preencoded.png](b2_563.jpg)

deep state → word → read back in at the bottom
For everyday inferences, the paper calls it “a cop out”
12

### Notes:
A fourth workaround, and the most common one today, is chain-of-thought. In our grid: the deep state is written out as a word, and that word is read back in at the bottom of the next token. That's a deep-to-shallow path, so the state doesn't have to keep climbing. [click] It genuinely adds power — there are proofs that it makes transformers more expressive (Merrill & Sabharwal 2024; Li et al. 2024) — and it's why frontier models 'think'. [click] But for small, routine updates — like picking the meaning of 'bank' — it's wasteful: lots of tokens, and it fills the context window. [click] The paper calls it a cop-out for everyday inferences. Their analogy: talking yourself through calculus is fine; reminding yourself who's who on every page of a novel is weird. So the paper's preferred fix is recurrence.

<!-- Slide number: 13 -->
THE PAPER
OUR EXTENSION
The problem
Why
Workarounds
Recurrence
Directions
Our idea
Our results
Recurrence: a loop, unrolled through time

s
s1
s2
s3
s4
=

x
x1
x2
x3
x4
folded: one cell, a loop
unrolled: one copy per time step
Same cell at every step, passing the state forward
13

### Notes:
The paper's preferred fix is recurrence, so let's be precise about what that means. A recurrent network is a single cell with a loop: its state feeds back into itself at the next step. [click] Unrolling the loop through time gives a chain — one copy per input, with the state passed forward. [click] Same weights at every step. For an RNN there's exactly one way to unroll it. For a transformer, there are several — that's the next slide.

<!-- Slide number: 14 -->
THE PAPER
OUR EXTENSION
The problem
Why
Workarounds
Recurrence
Directions
Our idea
Our results
Three ways to add a loop to a transformer

Depth
Step
Depth + step
loop back down
pass sideways
down and forward
A real loop runs step by step, so it can't be trained in parallel over tokens
14

### Notes:
A transformer has two grid axes — layers and tokens — so there are three basic ways to add a loop. [click] Depth: send activity from deep layers back down to shallow ones — the stack loops on itself. [click] Step: pass a state sideways, within a layer, from one token to the next — like an SSM. [click] Depth plus step: send a deep result down into the next token's shallow layers. [click] And the paper's key definition: a real recurrence step is a dependency that cannot be parallelized across the sequence during training. Indefinite state tracking needs exactly that; anything fully parallel stays limited. The paper also counts a third ordered axis — autoregressive steps at run time — but these two grid axes are enough for us.

<!-- Slide number: 15 -->
THE PAPER
OUR EXTENSION
The problem
Why
Workarounds
Recurrence
Directions
Our idea
Our results
Five recurrent designs: only some escape the depth limit

Depth
Depth + step
Depth + step
Depth + step
Step
Looped transformer
Chunk by chunk
Feedback, every token
Latent thoughts
State-space models (SSMs)
Universal transformer
Recurrent memory transformer
Feedback transformer
COCONUT
Mamba, DeltaNet, RWKV-7
✗
✓
✓
~
~
depth-limited
escapes the limit
escapes the limit
depends
depends
15

### Notes:
Now real designs from the literature, each tagged with the axis from the previous slide. [click] Looped or universal transformers recur in depth. Popular and useful — but they don't escape the limit: the state still has to climb within each pass. [click] Chunk-by-chunk models, like the recurrent memory transformer, process a block of tokens in parallel and pass a state from the top of one chunk to the bottom of the next — depth plus step. That passes state on indefinitely. [click] Feedback transformers send deep activity back to shallow layers at every token — fully recurrent. [click] Latent-thought models like COCONUT run several internal steps per token; some can track state, some can't. [click] And state-space models and linear attention recur sideways, within a layer — whether that helps depends on the update rule. That's the next slide.

<!-- Slide number: 16 -->
THE PAPER
OUR EXTENSION
The problem
Why
Workarounds
Recurrence
Directions
Our idea
Our results
The litmus test: track 5 cups through many swaps

Fixed-depth transformers and Mamba-style SSMs
fail as the list gets long
A
B
C
D
E
swap 1↔3
swap 2↔5
swap 1↔4
…
→ which order now? (120 possible orders)
we use this in our tests
Merrill et al. 2025, cited by the paper; holds under standard complexity assumptions.
16

### Notes:
Now scale up our ball puzzle: track all five cups at once. This is the standard litmus test for real state tracking. Five cups, A to E. [click] A long list of swaps. [click] After the swaps, which order are the cups in? There are 120 possibilities. [click] Merrill and colleagues proved — under standard complexity assumptions — that transformers and Mamba-style linear state-space models can't solve this for arbitrary lengths, even though SSMs look recurrent. They call it the 'illusion of state'. In theory papers this is the S5 word problem. [click] Remember these cups — it's exactly the test we use in our own experiments.

<!-- Slide number: 17 -->
THE PAPER
OUR EXTENSION
The problem
Why
Workarounds
Recurrence
Directions
Our idea
Our results
Which fixes can really track state?

Chain-of-thought, fully recurrent nets
strongest, but sequential

DeltaNet variants, RWKV-7, PaTH
stronger, still parallel

Transformer ≈ Mamba-style SSM
fails the cup test

power to track state
Our summary of the paper's claims (sections 3–5).
17

### Notes:
So being recurrent is necessary but not enough. The update rule matters. [click] At the bottom: transformers and Mamba-style linear SSMs have about the same power here — both fail the cup test. [click] In the middle: DeltaNet with negative eigenvalues, RWKV-7 and PaTH attention go beyond transformers while staying parallel-trainable — the paper is optimistic about these. [click] At the top: chain-of-thought and fully recurrent networks with a nonlinear update — the most power, but sequential. The paper organizes all of this into one map.

<!-- Slide number: 18 -->
THE PAPER
OUR EXTENSION
The problem
Why
Workarounds
Recurrence
Directions
Our idea
Our results
The paper's map of recurrent transformers
tokens per recurrence step →
>1
= 1
<1
Looped transformer
Recirculation
empty — open territory
Depth
Block-recurrent
Mamba, DeltaNet, RWKV-7
DeltaProduct
Step
Recurrent memory
Feedback transformer
COCONUT
Depth + step
18

### Notes:
This is the paper's main organizing contribution: a map. Rows are the three axes we saw — depth, step, or both. Columns are how many tokens go into one recurrence step: more than one (chunks), exactly one, or fewer than one — several internal steps per token. Each cell lists example architectures. [click] In the paper's table one cell is empty: depth recurrence with several steps per token. The text points at this region, feeding deep layers back into shallow ones, as worth exploring. Keep this map in mind; we'll place our own model on it.

<!-- Slide number: 19 -->
THE PAPER
OUR EXTENSION
The problem
Why
Workarounds
Recurrence
Directions
Our idea
Our results
Five research directions the paper recommends
Stronger SSMs (DeltaNet, RWKV-7) + attention

we try a hybrid

![preencoded.png](b1_907.jpg)
Objectives that help feedforward models track state

we try a related loss

![preencoded.png](b2_911.jpg)
Coarser recurrence: per sentence, not per token

![preencoded.png](b3_915.jpg)
Reuse the alignment between layers for deep → shallow links

![preencoded.png](b4_918.jpg)
Add recurrence after pretraining

we try this

![preencoded.png](b5_921.jpg)
19

### Notes:
The paper closes with five directions. [click] One: stronger state-space models — DeltaNet variants, RWKV-7 — and hybrids that mix them with attention, which beat either alone (Merrill et al. 2026). [click] Two: training objectives and priors that help ordinary feedforward transformers approximate state tracking, ideally with structured, compositional states. [click] Three: coarser recurrence — recur per sentence instead of per token, which is cheaper. [click] Four: layers share a representation space thanks to residual connections, which is why looping layers can work even without retraining; canon layers use the same idea across tokens. That alignment could make deep-to-shallow links easy to add. [click] Five: train efficiently. Pretrain the fast parallel transformer first and add recurrence later, with tricks like truncated backpropagation. The green tags mark the directions our experiment touches, some only loosely.

<!-- Slide number: 20 -->
THE PAPER
OUR EXTENSION
The problem
Why
Workarounds
Recurrence
Directions
Our idea
Our results
Our take on the paper

Strong
Missing
One simple, unifying picture
No experiments of its own

![preencoded.png](b1_935.jpg)

![preencoded.png](b2_941.jpg)
A useful map of the options
Which fix works — at what cost?

![preencoded.png](b1_937.jpg)

![preencoded.png](b2_943.jpg)

So we built one of the fixes and tested it

![preencoded.png](b3_946.jpg)
20

### Notes:
Our assessment. [click] What's strong: one simple picture — the grid — explains a whole family of failures, and the map cleanly separates models that look recurrent but behave very differently. It's also fair: it explains why transformers still work so well. [click] What's missing: it's a position paper with no experiments of its own. It proposes fixes — including adding recurrence to an already-pretrained model — but doesn't test which fix actually works, or at what cost. [click] So we picked one of the fixes and tested it.

<!-- Slide number: 21 -->
OUR EXTENSION

A world state for the transformer

Keep the state at the bottom, where every layer can see it

### Notes:
Now our extension. The paper's diagnosis: the state climbs the stack and runs out of depth. Our idea is simple: what if the state never climbs at all? Keep it at the very bottom, update it once per token with a small recurrent cell, and feed it into every token's input — so every layer at every token can see the current state.

<!-- Slide number: 22 -->
THE PAPER
OUR EXTENSION
The problem
Why
Workarounds
Recurrence
Directions
Our idea
Our results
The World-State Transformer

st = GRU( st−1 , xt )
a small recurrent cell (GRU), one update per token

ht = et + W · st
added to each token's embedding
Never climbs
Seen by every layer
Attention unchanged

![preencoded.png](b3_1012.jpg)

![preencoded.png](b3_1014.jpg)

![preencoded.png](b3_1016.jpg)
22

### Notes:
The model is just two equations. [click] A small GRU — a classic gated recurrent cell — runs next to the transformer and updates a state once per token, from the previous state and the current token. [click] That state is projected and added to the token's embedding before layer 1 — so it's part of every token's input. [click] Three consequences: the state moves sideways and never climbs; every layer at every token sees it; and attention is untouched, so look-ups still work. How we train it matters a lot, and we'll get to that in two slides. One technical point: because the GRU is nonlinear, it can represent the cup-tracking problem exactly — unlike a Mamba-style linear SSM.

<!-- Slide number: 23 -->
THE PAPER
OUR EXTENSION
The problem
Why
Workarounds
Recurrence
Directions
Our idea
Our results
Watch a sentence flow through (simplified)
answer: “unlikely” ✓

transformer

Fred
fishing
fishing trip
bank = river
bank = river
world state

Fred
fishing pole
drove to
the bank
ATM?
tokens
“river” is already in layer 1 when “ATM?” arrives
Illustration only. Our experiments test cup states, not word meanings.
23

### Notes:
Let's watch a sentence flow through. This is only an illustration of the mechanism: our experiments test cup states, not word meanings, and a real GRU state isn't readable like this. [click] 'Fred' — the state starts tracking Fred. [click] 'fishing pole' — the state now carries 'fishing'. [click] 'drove to' — a fishing trip. [click] 'the bank' — the state resolves bank = river, and every layer at this token sees it. [click] 'ATM?' — the state still says river, and it's fed into the very first layer of this token. [click] So the answer can use the right meaning immediately. Compare with the paper's figure: there, 'river' was stuck deep in the stack and the shallow layers of 'ATM?' never saw it.

<!-- Slide number: 24 -->
THE PAPER
OUR EXTENSION
The problem
Why
Workarounds
Recurrence
Directions
Our idea
Our results
The catch: left alone, the model ignores the state

Naive training
+ a state loss (and a short warm-up)

attention shortcut

must predict the state from sₜ alone

head

Attention solves the short training sequences, so the state is never learned
A tiny head forces the state to be exact. Used only in training.
8–16× longer than trained:  0.01
8–16× longer than trained:  1.00
Cup task. State loss alone: 0.92; warm-up = attention off for the first 10% of training.
24

### Notes:
There's a catch, and it was our most interesting finding. [click] If you just train everything together, the model ignores the state. Attention can solve the short training sequences on its own, so the state never gets learned, and on longer sequences accuracy is at chance: 0.01. [click] The fix is a state loss. A tiny linear head has to predict the true state, here the cup arrangement, from the GRU state alone. That forces the state to be exact. The head is only used in training. The loss alone gets 0.92; adding a short warm-up, with attention off for the first 10% of training so the state learns first, gets 1.00. One caveat: on this synthetic task a wider state also works when attention is off early, but the state loss is what carried over to GPT-2 and the language model.

<!-- Slide number: 25 -->
THE PAPER
OUR EXTENSION
The problem
Why
Workarounds
Recurrence
Directions
Our idea
Our results
How it compares with the existing fixes (our view)
Approach
Escapes depth limit?
Cost
On a pretrained model?

Chain-of-thought
✓
many extra tokens
✓

Looped transformer
✗
more compute
✓

Mamba-style SSM
✗
cheap
✗  new model

DeltaNet(−), RWKV-7
partly
cheap
✗  new model

World-State (ours)
✓
one small cell, sequential
✓  GPT-2
25

### Notes:
How does this compare with the fixes from the paper? [click] Chain-of-thought escapes the depth limit, but costs many extra tokens. [click] Looped transformers stay depth-limited. [click] Mamba-style SSMs suffer the illusion of state, and you have to train a new model. [click] DeltaNet with negative eigenvalues and RWKV-7 go beyond transformers and stay cheap — but they're new architectures, trained from scratch. [click] Ours escapes the limit thanks to a nonlinear state; its cost is one small recurrent cell, which runs sequentially; and it can be bolted onto an existing pretrained model — we tested that on GPT-2.

<!-- Slide number: 26 -->
THE PAPER
OUR EXTENSION
The problem
Why
Workarounds
Recurrence
Directions
Our idea
Our results
Where it sits on the paper's map
tokens per recurrence step →
>1
= 1
<1
Same cell as Mamba…

Depth
…but nonlinear, and beside attention

Mamba, DeltaNet, RWKV-7…
★ ours

Step

Depth + step
Loosely touches three of the paper's directions:
hybrid with attention
an objective for the state
recurrence after pretraining (test 2)
26

### Notes:
On the paper's map, our model recurs sideways, one step per token. [click] So it lands in the same cell as Mamba, DeltaNet and RWKV-7. [click] [click] But our update is nonlinear, which is what lets it pass the cup test, and it runs beside attention as a plug-in rather than replacing it. The paper notes that pairing step recurrence with attention also helps training, because attention gives a direct path to the whole history and avoids the classic RNN credit-assignment problem. [click] It also touches three of the paper's directions — loosely: it's a recurrent-plus-attention hybrid, it uses a training objective for the state, and in our second test we add the recurrence to an already-pretrained GPT-2.

<!-- Slide number: 27 -->
THE PAPER
OUR EXTENSION
The problem
Why
Workarounds
Recurrence
Directions
Our idea
Our results
Test 1: trained on 32 swaps, still 100% at 2048

### Chart

| Category | Transformer (8 layers) | Same model, no state loss | World-State + state loss |
|---|---|---|---|
| 1–32 (train) | 0.997 | 1.0 | 1.0 |
| 33–64 | 0.361 | 0.448 | 1.0 |
| 65–128 | 0.008 | 0.058 | 1.0 |
| 129–256 | 0.008 | 0.015 | 1.0 |
| 257–512 | 0.009 | 0.01 | 1.0 |
5 cups, one swap per token
train on
32 swaps
Still 1.000 at length 2048 (64×)
test up to
2048 swaps
27

### Notes:
Test one: the cup task itself. Five cups, one swap per token; after every token the model outputs the full arrangement — 120 options. We train on length 32 and test up to 2048. [click] Gray: an 8-layer transformer — perfect inside the training length, then it falls to chance. Amber: our hybrid trained naively — same collapse. Green: the World-State Transformer with the state loss — 1.000 at every position. [click] And it stays at 1.000 all the way to 2048, 64 times the training length. A detail that confirms the paper: inside the training length, transformers need depth — 2 layers get 0.33, 4 layers 0.88, 8 layers 1.00. Small models, d = 128; 6 seeds up to 512, 3 seeds up to 2048; chance is 0.008.

<!-- Slide number: 28 -->
THE PAPER
OUR EXTENSION
The problem
Why
Workarounds
Recurrence
Directions
Our idea
Our results
Test 2: added to GPT-2, it solves 128-swap puzzles
“Cups: A B C D E. swap 1 3. swap 2 5. … Answer: C E A D B”

### Chart

| Category | Fine-tuned GPT-2 (3× longer training) | GPT-2 + world state |
|---|---|---|
| 8 | 1.0 | 1.0 |
| 16 | 0.95 | 1.0 |
| 32 | 0.009 | 1.0 |
| 64 | 0.007 | 1.0 |
| 128 | 0.001 | 1.0 |
1.00
at 128 swaps (fine-tuned: 0.00)

18.4
language quality kept (perplexity; controls 19.6–23.3)

0.01
with the state removed
28

### Notes:
Test two answers the paper's last direction: can we add recurrence to an already-pretrained model? We took GPT-2 small, 124 million parameters, and added the GRU state. Its projection starts at zero, so at step zero the model is exactly GPT-2. We first train the state with GPT-2 frozen, then fine-tune everything on WikiText mixed with cup puzzles in plain text, with 1 to 16 swaps. [click] The control is plain GPT-2 fine-tuned on the same mix, with the same kind of state loss read off its last layer. Even with three times more training it learns the training range and then collapses. Ours stays at 1.00. [click] At 128 swaps — 8 times the training range — ours gets 1.00, the control 0.00. [click] Language quality is kept compared with the fine-tuned controls: WikiText perplexity 18.4 versus 19.6 to 23.3. [click] And if we zero the state at test time, accuracy drops to 0.01 — the state is doing the work. This is our best variant, 2 seeds; a jointly trained variant reaches 0.99 at 128 swaps.

<!-- Slide number: 29 -->
THE PAPER
OUR EXTENSION
The problem
Why
Workarounds
Recurrence
Directions
Our idea
Our results
Test 3: one model learns language and cups together
Trained from scratch on stories + cup puzzles (length 32)

### Chart: cup accuracy at 64× training length

| Category | Cups at 64× training length |
|---|---|
| Transformer (best setting) | 0.008 |
| World-State | 0.994 |Language perplexity (lower = better)

Transformer (best setting)
3.77

World-State
3.72

Language-only transformer
3.69
About the same language quality, but only the World-State model tracks the cups
29

### Notes:
Test three is the most demanding: one model, trained from scratch, learning language — children's stories — and the cup task at the same time. Six layers, d = 384. [click] Far beyond the training length — at 64 times — the best transformer is at chance, 0.008, and the World-State model gets 0.994. [click] On language they're about the same: 3.77 for the transformer, 3.72 for ours, and 3.69 for a transformer that only learns language — so learning the cups costs us almost nothing. 'Best setting' means the cup-loss weight with the best perplexity that still learns the cups at length 32. With an even lower weight a transformer reaches 3.72 too, but then it stops learning the cups even at length 32. So on language it's a tie, not a win. [click] So: same language quality, but only our model tracks the state — at no cup-loss weight we tried did the transformer generalize beyond length 32. Two to four seeds per model.

<!-- Slide number: 30 -->
THE PAPER
OUR EXTENSION
The problem
Why
Workarounds
Recurrence
Directions
Our idea
Our results
Sanity checks and limits
Checks
Limits

Remove the state → chance

The state loss needs labels

![preencoded.png](b1_1284.jpg)

![preencoded.png](b5_1297.jpg)

Transformers at chance beyond training length

Small scale (≤ 124M parameters)

![preencoded.png](b2_1287.jpg)

![preencoded.png](b5_1300.jpg)

Fresh random test sequences

Perplexity: a tie, not a win

![preencoded.png](b3_1290.jpg)

![preencoded.png](b5_1303.jpg)

Re-weighting and longer fine-tuning don't help

The GRU is sequential → slower

![preencoded.png](b4_1293.jpg)

![preencoded.png](b5_1306.jpg)
30

### Notes:
A perfect score looked suspicious, so we checked a few things. [click] Zero the state at test time and accuracy drops to chance — the state is doing the work. [click] On the same evaluation every transformer is at chance beyond the training length, so the test isn't easy. [click] Test sequences are fresh random swaps, 120 classes — nothing to memorize. [click] And the controls fail: re-weighting the losses, three times longer fine-tuning, several seeds — no length generalization without the state loss. One caveat: on the synthetic task, a wider GRU state also works when attention is off early. Also, the cup task is a finite-state machine that a recurrent net can represent exactly — so the result is plausible, not magic; in practice the GRU drifts unless it's trained directly. [click] The limits: the state loss needs labels for the state — here the task's own labels, but a real language model has none; the scale is small; on language modeling it's a tie, not a win; and the GRU is sequential, so training is slower.

<!-- Slide number: 31 -->
Takeaways
The paper
Information only flows up, so the state runs out of depth. The fix is the right kind of recurrence.

Ours
A small recurrent state at the bottom plus a state loss tracks state 8–64× past the training length.
Next
State losses without labels, larger scale, comparison with DeltaNet and RWKV-7

### Notes:
To wrap up. [click] The paper: in a transformer, information only flows up, so a running state climbs the stack and runs out of depth. Chain-of-thought patches it; the real fix is recurrence — of the right kind, with an expressive update. [click] Our extension: put a small recurrent state at the bottom of the network and train it directly. We get near-perfect state tracking far beyond the training length — 64 times on the synthetic task and inside a language model trained from scratch, and 8 times inside a pretrained GPT-2 — at almost no cost in perplexity. [click] Next steps: state objectives that don't need labels, larger scale, and a head-to-head comparison with DeltaNet and RWKV-7.

<!-- Slide number: 32 -->

Thank you!

Questions?

Maximilian Bershtman & Shir Ben Meir

### Notes:
Thank you — we're happy to take questions.
