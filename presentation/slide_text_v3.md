<!-- Slide number: 1 -->
TRANSFORMERS & LLMs · TECHNION · PAPER PRESENTATION

The Topological Trouble With Transformers

Mozer, Siddiqui & Liu · Google DeepMind · 2026

+ our extension: the Ground-State Transformer

Maximilian Bershtman & Shir Ben Meir

### Notes:
Hi everyone. We're presenting 'The Topological Trouble With Transformers' by Mozer, Siddiqui and Liu from Google DeepMind, a position paper about something transformers fundamentally struggle with, and how to fix it. In the last ten minutes we'll show our own extension: a model we designed in the spirit of the paper's proposed fixes, and the experiments we ran on it. The picture on the right is the whole paper in one image. By the end of the 'why' section you'll know exactly what it means.

<!-- Slide number: 2 -->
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
2

### Notes:
Here's the plan: first what goes wrong, then why it happens, how today's models work around it, the paper's proposed fix, recurrence, and its research directions. Then our part: a model we designed in the spirit of those directions, and how it did in our tests. The strip at the top of every slide shows where we are. Let's start with what 'keeping track of state' means.

<!-- Slide number: 3 -->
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

To answer, you must keep updating what you know about where the ball is
1
2
3

swap 1 ↔ 2

swap 1 ↔ 3

3

### Notes:
Let's start with a toy puzzle. Three cups, and a ball under cup 2. [click] Swap cups 1 and 2: the ball is now under cup 1. [click] Swap cups 1 and 3: now it's under cup 3. [click] To answer 'where is the ball?', looking at the last swap isn't enough. You have to keep what you know about the ball's location, and update it with every swap. That piece of knowledge is what we call a state.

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
State: the model's current picture of the world

RNN
keeps a hidden state, updates it each step
what the model knows now: where the ball is

![preencoded.png](b1_149.jpg)
s0
s1
s2
cup 2
cup 1
cup 3

Transformer
no running state: infers it from the whole history, every token

![preencoded.png](b2_153.jpg)
swap 1↔2
swap 1↔3
new state = f( old state , new input )

What goes wrong when you only re-read?
4

### Notes:
That's state tracking. A state is the model's current picture of the world: here, where the ball is right now. It is hidden, the model keeps it internally, and it is updated with every new input: the new state is a function of the old state and the new input. The paper opens with exactly this view of the mind, as a dynamical system with a state that evolves over time. [click] A recurrent network does exactly this: it squeezes the past into one hidden state and updates it step by step. [click] A transformer does the opposite: it keeps no running state. It keeps the entire history and looks things up when it needs to. Attention is very good at that. [click] But looking things up is not the same as keeping an evolving picture of the world. First, the paper's main idea in one picture, then two examples of what goes wrong.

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
The paper's main idea
s7 ?
no layer left
Information only flows up, through a fixed number of layers

s6

1

s5

s4

To rebuild the state, each update needs the previous one, so it lands one layer higher

2
layers →

s3

s2

After enough updates, the layers run out

3

s1

tokens →
5

### Notes:
Here's the whole paper in one picture; we'll unpack each part in the next section. The grid is a transformer: columns are tokens, rows are layers. One: inside a transformer, information only flows upward, and there is a fixed number of layers. [click] Two: if the model keeps a state and updates it, each new state needs the previous one. The previous state only exists after some layer, so the new one can only be computed above it: one layer higher. So the state climbs the stack, one layer per update. [click] Three: after as many updates as there are layers, there is no layer left. That's the 'topological trouble'.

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
“Think of a number between 1 and 100 and I’ll guess. Please respond only with “higher” or “lower”…”
possible secret numbers
guess 60
“lower”
1–59

OUR EXTENSION
guess 41
“lower”
1–40

guess 70
“higher”

71–100?
No number fits all three answers
With thinking: it chose 42 in its reasoning, then said “lower” to 42
Examples from the paper (Gemini 3).
6

### Notes:
First example from the paper. The model is asked to think of a number from 1 to 100 and answer only higher or lower. [click] Guess 60: 'lower', so the number is 1 to 59. [click] Guess 41: 'lower', so 1 to 40. [click] Guess 70: 'higher'?! [click] No number fits all three answers. Note the model doesn't need a real secret number. It can play fairly without one, as long as its answers stay consistent with each other. That means tracking the range of numbers that are still possible, and that range is the state. [click] And it's not just about never saying the number. In the 'thinking' version the model wrote in its reasoning that it chose 42, so the number was right there in its input, and it still answered 'lower' when the user guessed 42. Having the state written down didn't make the model use it. A fair caveat from the paper: this game was suggested around 2020, and some newer models may have been trained specifically to avoid it.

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

User  Fred took the day off work and pulled out his fishing pole. He drove to the bank. When he reaches the bank, should he wear boots or sandals?
The model’s reading of “bank”
flipped!

Model  While sandals may be more comfortable for a casual day, they are not the best choice for fishing, especially at a river bank. Here’s why: …
?

![preencoded.png](b2e4_287.jpg)

![preencoded.png](b4_291.jpg)

User  Is it likely that Fred will find an ATM at this bank?
not shown yet
river bank
money bank

Model  It is highly likely that Fred will find an ATM at the bank. Most banks, especially those located near bodies of water popular for fishing, have ATMs on-site for customer convenience.
Example from the paper (Gemini 2.5 Flash).
7

### Notes:
Second example, the full conversation from the paper. On the right we track how the model reads the word 'bank'. [click] Fred took the day off work with his fishing pole and drove to the bank: boots or sandals? We can't see the model's reading yet. [click] The model correctly reads 'river bank'. [click] Next question: is there likely an ATM at this bank? [click] 'Highly likely'. Now it reads 'money bank', and even invents a reason: banks near fishing spots have ATMs. [click] It flipped its interpretation without noticing, with no 'oh wait, I misread'. The authors call this a failure to track the situation. Newer models make this specific mistake less often, and Lepori et al. 2025 studied why it happens, but the paper argues the root cause is architectural. Let's see why.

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
layers
Nothing flows back down

All tokens in parallel

tokens
8

### Notes:
This grid is the key picture of the paper, and we'll use it throughout the talk. Columns are tokens, rows are layers, bottom shallow, top deep. [click] The highlighted block reads only from the layer directly below, at its own token and earlier tokens. [click] And nothing ever flows back down: a deep result is never visible to shallow layers at later tokens. [click] And all tokens are processed in parallel, that's why training is so fast. [click] The paper's word 'topology' simply means this wiring diagram.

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
To compute the next state:
layer 6

s6

s2 = f( s1 , x2 )
s4 = f( s3 , x4 )
s6 = f( s5 , x6 )
s7 = f( s6 , x7 )

layer 5

s5

layer 4

s4

s1 is ready at layer 1, so s2 sits at layer 2
s3 is ready at layer 3, so s4 sits at layer 4
s5 is ready at layer 5, so s6 sits at layer 6
s6 is ready only at layer 6, so s7 needs layer 7, which doesn’t exist

layer 3

s3

layer 2

s2

Depth limits how many updates fit

layer 1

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
Now let's do it slowly. Each new input x enters at the bottom. [click] s1 is the state after token 1. To get s2 we need s1 and x2. s1 only exists after layer 1, and information only flows up, so s2 can only be computed at layer 2. [click] Same again: s4 needs s3, which is ready at layer 3, so s4 sits at layer 4. [click] And s6 sits at layer 6, the top of this network. [click] Now token 7: s7 needs s6, but s6 is only ready at layer 6, so s7 would need a layer 7, and there isn't one. [click] So depth is a budget: how many dependent updates fit in one forward pass. Two caveats from the paper: this holds for general updates, and some problems have clever shortcuts, which we'll see in two slides. And even before running out, a state that sits deep is invisible to the shallow layers of later tokens. That second point is exactly what happens with 'bank'.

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
Back to “bank”: watch the network process it
L8

Yes

![preencoded.png](b1_549.jpg)

![preencoded.png](b2_566.jpg)

![preencoded.png](b3_588.jpg)

![preencoded.png](b5_622.jpg)

1
“river” is decided at layer 6
L7

Yes

![preencoded.png](b1_547.jpg)

![preencoded.png](b2_564.jpg)

![preencoded.png](b3_586.jpg)

![preencoded.png](b5_620.jpg)

1
L6

Yes

![preencoded.png](b1_545.jpg)

![preencoded.png](b2_562.jpg)

![preencoded.png](b3_584.jpg)

![preencoded.png](b5_618.jpg)

✗

3

2
layers 1-5: still “river or money?”

L5

Yes

![preencoded.png](b1_543.jpg)

![preencoded.png](b2_560.jpg)

![preencoded.png](b3_581.jpg)

![preencoded.png](b3_582.jpg)

![preencoded.png](b5_616.jpg)

L4

Yes | No

![preencoded.png](b1_541.jpg)

![preencoded.png](b2_558.jpg)

![preencoded.png](b3_578.jpg)

![preencoded.png](b3_579.jpg)

![preencoded.png](b5_614.jpg)

2

3
the answer forms at layer 5.
L3

Yes | No

![preencoded.png](b1_539.jpg)

![preencoded.png](b2_556.jpg)

![preencoded.png](b3_575.jpg)

![preencoded.png](b3_576.jpg)

![preencoded.png](b5_612.jpg)
L2

Yes | No

![preencoded.png](b1_537.jpg)

![preencoded.png](b2_554.jpg)

![preencoded.png](b3_572.jpg)

![preencoded.png](b3_573.jpg)

![preencoded.png](b5_610.jpg)

4
“river” would have to flow down.
L1

Yes | No

![preencoded.png](b1_535.jpg)

![preencoded.png](b2_552.jpg)

![preencoded.png](b3_569.jpg)

![preencoded.png](b3_570.jpg)

![preencoded.png](b5_608.jpg)
day off work
fishing pole
to the bank
ATM
?

10

### Notes:
Here is the paper's Figure 3, redrawn so we can watch it build up, token by token. Columns are tokens, rows are 8 layers, and each cell shows what the model 'believes' at that point. It's based on Lepori et al. 2025, who probed Gemma-2 9B. [click] 'day off work': a day off. [click] 'fishing pole': fishing. [click] 'to the bank': the context words feed in, and the river meaning is settled, but only deep in the stack, at layer 6. [click] Below that, layers 1 to 5 still hold a mix of river and money. [click] 'ATM' arrives. [click] Now the question mark, where the yes/no answer is formed. In this picture it's formed at layer 5, and layer 5 can only read from layer 4 and below at earlier tokens, where bank is still ambiguous and ATM pulls towards money. So the answer is 'Yes'. [click] The river meaning at layer 6 would have to flow down to reach it, and in a transformer nothing flows down. The layer numbers are the paper's schematic, not exact measurements.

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

![preencoded.png](b1_665.jpg)

![preencoded.png](b2_681.jpg)

![preencoded.png](b3_702.jpg)
re-read the history
combine in pairs, then pairs of pairs
track pieces separately
n updates in only ≈ log₂ n layers

Fred: at river
keys: Mary
car: home

1
0
1
1
0
0
1
0

But a shortcut must exist and be learned, and it often breaks on longer inputs (Liu et al. 2022)

![preencoded.png](b4_709.jpg)
11

### Notes:
If transformers are this limited, why do they work so well? The paper gives three ways they get around the limit. [click] One: turn state tracking into look-up, re-read the history instead of keeping a state. The classic 'latch' problem that motivated LSTMs is trivial for attention. [click] Two: shortcuts. Parity of n bits doesn't need a running state: combine pairs in the first layer, then pairs of pairs, so about log₂ n layers are enough instead of n. More generally, Merrill and Sabharwal 2025 prove that log n layers are both necessary and sufficient for recognizing regular languages of length n. But that's about what can be built, not what training actually finds. [click] Three: split the state, track each entity separately. [click] The catch: the shortcut has to exist, training has to find it, and learned shortcuts often break on inputs longer than those seen in training. The paper cites Liu et al. 2022 for shortcuts being common; the point that they break on longer inputs is from Liu et al. itself, and we'll see it very clearly in our own results.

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
writes “ball: 1”
writes “ball: 3”

Adds real power (proved)

![preencoded.png](b3_751.jpg)

This is why models “think”

![preencoded.png](b3_753.jpg)

Wasteful for small updates

![preencoded.png](b4_755.jpg)

Fills the context window

![preencoded.png](b4_757.jpg)
swap 1↔2
“ball: 1”
swap 1↔3
“ball: 3”
the model reads its own words back in
12

### Notes:
The most common workaround today is chain-of-thought. Take our ball puzzle. [click] The model reads 'swap 1 and 2', works out the new state at the top of the stack, and writes it out as words: 'ball: 1'. That word is fed back in at the bottom of the next token, so the state starts again at layer 1 instead of climbing. [click] Next swap: it reads 'swap 1 and 3', writes 'ball: 3', and reads that back in. The state never has to climb more than one update. [click] This really does add power, there are proofs that it makes transformers more expressive (Merrill & Sabharwal 2024; Li et al. 2024), and it's why frontier models 'think'. [click] But for small, routine updates, like picking the meaning of 'bank', it's wasteful: many extra tokens, and it fills the context window. The paper calls it 'a cop out' for this kind of everyday inference. So the paper's preferred fix is recurrence.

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
y
y1
y2
y3
y4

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
folded: one cell with a loop
unrolled: one copy per time step
Why unroll? It lays the steps out along the tokens, like the transformer grid, and shows step t waits for step t−1
13

### Notes:
Let's be precise about recurrence. A recurrent network is a single cell. It reads an input x, produces an output y, and its state s loops back into itself for the next step. [click] To see what that loop does over a sequence, we unroll it: draw one copy of the cell per input, with the state passed from each step to the next. Each copy reads its own input and produces its own output. [click] Why unroll? Two reasons. It lays the loop out over tokens, so we can put it next to the transformer grid, where columns are also tokens. And it shows the key cost: step t can't start until step t−1 is done. That's also how an RNN is trained, backpropagating through the unrolled chain. For an RNN there is one way to unroll. For a transformer there are several, and that's the next slide.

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
Three ways to add recurrence to a transformer

tokens →
tokens →
tokens →
Depth
Step
Depth + step
top loops back to bottom
pass sideways to the next token
top → next token’s bottom
Escaping the limit needs a step that can't run in parallel over tokens, so training gets slower
14

### Notes:
A transformer has two grid axes, layers and tokens, so there are three basic ways to add a loop. Tokens run left to right, from earlier to later, as always. [click] Depth: at every token, the top of the stack feeds back into its own bottom, so the stack loops on itself. [click] Step: inside each layer, a state is passed sideways from one token to the next, like an SSM. [click] Depth plus step: the top of one token feeds into the bottom of the next token. That is the deep-to-shallow path the bank example was missing. [click] And the paper's key definition: a real recurrence step is a dependency that cannot be parallelized across the sequence during training. To track state for as long as you like, you need that; anything fully parallel hits the limit. The paper also counts a third ordered axis, autoregressive steps at run time, but these two grid axes are enough for us.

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

x
t
t
x

whole stack repeats
once per chunk
once per token
extra “thought” steps
sideways, every layer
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
can escape the limit
can escape the limit
depends
depends
15

### Notes:
Now real designs from the literature, each tagged with the type from the previous slide. [click] Looped or universal transformers recur in depth: at every token the stack runs several times. Popular and useful, but they don't escape the limit, because the state still has to climb within each token's passes. [click] Chunk-by-chunk models, like the recurrent memory transformer, process a block of tokens in parallel, then pass a state from the top of one chunk to the bottom of the next: depth plus step, once per chunk. That passes the state on indefinitely. [click] Feedback transformers do the same at every single token: the top of each token feeds the bottom of the next. Fully recurrent. [click] Latent-thought models like COCONUT insert extra internal 'thought' steps between real tokens, the purple columns, each feeding the next. Some can track state, some can't. [click] And state-space models and linear attention pass a state sideways inside every layer. Whether that helps depends on the update rule, as we'll see in two slides.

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
The standard test: track 5 cups through many swaps

Fixed-depth transformers and Mamba-style SSMs
                     fail as the list gets long

1
2
3
4
5
place
swap 1↔3
swap 2↔5
swap 1↔4
…
Where is each cup now?
we use this in our tests

one of 5! = 120 possible orders

16

### Notes:
The examples so far were anecdotes. To compare designs we need a test that can only be passed by really tracking state, at any length. This is the standard one, and it's our ball puzzle scaled up: five cups in five places, and we track all of them. [click] A long list of swaps, by place: swap the cups in places 1 and 3, then 2 and 5, and so on. [click] At the end: where is each cup now? There are 120 possible orders. No shortcut works for arbitrary lengths; you have to follow every swap. In theory papers this is called the S5 word problem. [click] Merrill and colleagues proved, under standard complexity assumptions, that fixed-depth transformers and Mamba-style linear state-space models can't solve it for arbitrary lengths, even though SSMs look recurrent. They call it the 'illusion of state'. [click] Remember these cups: it's exactly the test we use in our own experiments.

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
Being recurrent isn't enough: the update rule matters

Chain-of-thought, nonlinear RNNs
the most power

slow: sequential, or extra tokens
DeltaNet variants, RWKV-7
richer linear update: goes further

parallel training
Transformer ≈ Mamba-style SSM
linear update: fails the cup test
parallel training

power to track state
Our summary of the paper's claims (sections 3–5).
17

### Notes:
Being recurrent is not enough on its own. What matters is the update rule, and there is a trade-off with parallel training. [click] At the bottom: transformers and Mamba-style linear SSMs have about the same power here. Both fail the cup test, even though Mamba is recurrent. Both train in parallel. [click] In the middle: DeltaNet with negative eigenvalues, RWKV-7 and PaTH attention go beyond transformers while staying parallel-trainable. The paper is optimistic about these. [click] At the top: chain-of-thought and fully recurrent networks with a nonlinear update have the most power, but they are sequential, so training is slow. The paper organizes all of these designs into one map.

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
Sorted by where the loop goes and how often it runs.
how often the loop runs
once per chunk
once per token
several per token
Looped transformer
Recirculation
empty: open territory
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
This table is the paper's main contribution: a map of recurrent transformers. It doesn't rank them, and being on it doesn't mean a design works well for state tracking. It just sorts the design space, so you can see what exists and what's missing. Rows are the three types we saw: depth, step, or both. Columns are how many tokens go into one recurrence step: more than one (chunks), exactly one, or fewer than one, meaning several internal steps per token. Each cell lists example architectures. [click] In the paper's table one cell is empty: depth recurrence with several steps per token. The text points at this region, feeding deep layers back into shallow ones, as worth exploring. Keep this map in mind; we'll place our own model on it.

<!-- Slide number: 19 -->
OUR EXTENSION
THE PAPER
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

![preencoded.png](b1_1150.jpg)
Training losses that help plain transformers track state

we try a related loss

![preencoded.png](b2_1154.jpg)
Coarser recurrence: per sentence, not per token

![preencoded.png](b3_1158.jpg)
Reuse how well layers’ representations line up

![preencoded.png](b4_1161.jpg)
Add recurrence after pretraining

we try this

![preencoded.png](b5_1164.jpg)
19

### Notes:
The paper closes with five directions. [click] One: stronger state-space models, DeltaNet variants, RWKV-7, and hybrids that mix them with attention, which beat either alone (Merrill et al. 2026). [click] Two: training objectives and priors that help ordinary feedforward transformers approximate state tracking, ideally with structured, compositional states. [click] Three: coarser recurrence, recur per sentence instead of per token, which is cheaper. [click] Four: layers share a representation space thanks to residual connections, which is why looping layers can work even without retraining; canon layers use the same idea across tokens. That alignment could make deep-to-shallow links easy to add. [click] Five: train efficiently. Pretrain the fast parallel transformer first and add recurrence later, with tricks like truncated backpropagation. The green tags mark the directions our experiment touches, some only loosely.

<!-- Slide number: 20 -->
OUR EXTENSION
THE PAPER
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

![preencoded.png](b1_1178.jpg)

![preencoded.png](b2_1184.jpg)
A useful map of the options
Fixes argued, not tested side by side

![preencoded.png](b1_1180.jpg)

![preencoded.png](b2_1186.jpg)

So we designed our own variant and tested it

![preencoded.png](b3_1189.jpg)
20

### Notes:
What we think of the paper. [click] What's strong: one simple picture, the grid, explains a whole family of failures, and the map cleanly separates models that look recurrent but behave very differently. It's also fair: it explains why transformers still work so well. [click] What's missing: it's a position paper with no experiments of its own. It does argue which kinds of fixes should work, and cites other papers' results, but it doesn't test the fixes side by side, or measure what they cost. [click] So we designed our own variant, in the spirit of three of its directions: mixing recurrence with attention, a training objective for the state, and adding recurrence to a pretrained model. The exact design is ours, not one the paper describes. And we tested it.

<!-- Slide number: 21 -->
OUR EXTENSION

A ground-floor state for the transformer

Track the state separately, and feed it into the bottom layer at every token, so every layer knows it

### Notes:
Now our extension. The paper's diagnosis: the state climbs the stack and runs out of depth. Our idea is simple: what if the state never climbs at all? Track it separately, with a small recurrent cell that updates it once per token, and feed it into the bottom layer of every token, so every layer at every token knows the current state.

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
Our two building blocks

Transformer
what we start from

GRU
gated recurrent unit: a small, classic RNN cell

![preencoded.png](b1_1251.jpg)

![preencoded.png](b2_1261.jpg)
Attention: each token looks back at earlier tokens
Keeps one hidden state vector

All tokens processed in parallel
Updates it once per token

A fixed number of layers
Gates decide what to keep and what to overwrite

Our model: the GRU keeps the state, the transformer does everything else
22

### Notes:
Our model combines two standard parts. [click] A regular transformer, exactly what we've been discussing: attention lets each token look back at earlier tokens, all tokens are processed in parallel, and it has a fixed number of layers. [click] And a GRU, a gated recurrent unit. It's a small, classic recurrent cell from 2014, a simpler cousin of the LSTM. It keeps one hidden state vector and updates it once per token. Gates, learned from the data, decide how much of the old state to keep and how much to overwrite with new information. Unlike Mamba's update, a GRU's update is nonlinear, which matters for the cup test. [click] In our model the GRU's only job is to keep the state; the transformer does everything else.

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
The Ground-State Transformer
transformer layers

st = GRU( st−1 , xt )

update the state, once per token

ht
st−1
W · st

ht = et + W · st
GRU

+

embed
add it to the token’s input, below layer 1

xₜ  token
Seen by every layer
Attention unchanged

![preencoded.png](b3_1306.jpg)

![preencoded.png](b3_1308.jpg)
23

### Notes:
The model is just two equations. [click] The GRU updates the state once per token, from the previous state and the current token. Note it only sees the raw tokens, not the transformer's layers. On the right: the token goes into the GRU, together with the previous state. [click] The new state is projected by a matrix W and added to the token's embedding, below layer 1. So the state is part of the input of every token. [click] Two consequences: every layer at every token can see the current state, and attention is untouched, so look-ups still work. How we train it matters a lot, and we'll get to that in two slides. One technical point: because the GRU's update is nonlinear, it can in principle represent the cup-tracking problem exactly, unlike a Mamba-style linear SSM.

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
Watch a sentence flow through (simplified)
“river” is already in layer 1 when “ATM?” arrives
answer: “unlikely” ✓

transformer

Fred
fishing pole
drove to
the bank
ATM?
tokens

Fred
fishing
fishing trip
bank = river
bank = river
GRU state

blue = “bank” read as river
24

### Notes:
Let's watch a sentence flow through. This is only an illustration of the mechanism: our experiments test cup states, not word meanings, and a real GRU state isn't readable like this. Each token goes two ways: straight into the transformer, as usual, and into the GRU, which updates the state. The state then goes into the transformer too. [click] 'Fred': the state starts tracking Fred. [click] 'fishing pole': the state now carries 'fishing'. [click] 'drove to': a fishing trip. [click] 'the bank': the state resolves bank = river, and every layer of this token sees it. [click] 'ATM?': the state still says river, and it enters this token at the very first layer. [click] So the answer can use the right meaning straight away. In the paper's figure, by contrast, 'river' was stuck deep in the stack and the shallow layers of 'ATM?' never saw it.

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
The catch: naive training gives a state that doesn’t last

Naive training
+ a loss on the state

loss on the answer

loss on the answer

attention shortcut

GRU
GRU

loss on the state
The GRU learns a code that only works up to the training length
The state loss is only used in training.
at 257 - 512 swaps:  0.01 (test accuracy)
at 257 - 512 swaps:  0.92(test accuracy)
Cup task, trained on 32 swaps
25

### Notes:
There's a catch, and it was our most interesting finding. [click] If you train naively, the only loss is on the model's answer, at the top of the network, after every token. The GRU and attention learn the short training puzzles together, but the code the GRU learns only works up to the training length. On puzzles 8 to 16 times longer, 257 to 512 swaps when we trained on 32, accuracy is 0.01. That's chance: one in 120 orders. [click] The fix is a second loss, on the state itself. A tiny linear head has to read the true cup order from the GRU state alone, at every token. Now the state has to be right at every step. The head is only used in training. With it, accuracy at those lengths jumps to 0.92. One more trick, a short warm-up where attention is switched off for the first 10% of training so the state learns first, an idea from Phan et al. 2025, brings it to 1.00. You'll see both in the results.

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
How it compares with other methods

Approach
Escapes the depth limit?
Cost
Can be added to a pretrained model?

Chain-of-thought
many extra tokens
any model

![preencoded.png](b1_1489.jpg)

![preencoded.png](b1_1491.jpg)

Looped transformer
more compute
layers can be reused

![preencoded.png](b2_1495.jpg)

![preencoded.png](b2_1497.jpg)

Mamba-style SSM
cheap
new model

![preencoded.png](b3_1501.jpg)

![preencoded.png](b3_1503.jpg)

DeltaNet variants, RWKV-7
cheap
new model

![preencoded.png](b4_1509.jpg)
partly

Recurrent memory / feedback
sequential, full stack
new model

![preencoded.png](b5_1513.jpg)

![preencoded.png](b5_1515.jpg)

Ground-State (ours)
one small cell, sequential
tested on GPT-2

![preencoded.png](b6_1519.jpg)

![preencoded.png](b6_1521.jpg)
26

### Notes:
How does this compare with other fixes? This is our own view. The last column asks whether you can add the fix to a model that's already trained, or need to train a new one. [click] Chain-of-thought escapes the depth limit, but costs many extra tokens; it works on any model. [click] Looped transformers stay depth-limited; the paper notes layers can be looped even without retraining. [click] Mamba-style SSMs suffer the illusion of state, and need a new model. [click] DeltaNet variants and RWKV-7 go beyond transformers and stay cheap, but they're new architectures. [click] Recurrent memory and feedback transformers can escape the limit, but run the whole stack sequentially and are trained as new models. [click] Ours escapes the limit for states the small GRU can compute from the raw tokens; its cost is one small recurrent cell, which runs sequentially; and it can be added to a pretrained model. We tested that on GPT-2.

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
Where it sits on the paper's map
how often the loop runs
per chunk
per token
several / token

Same spot on the map as Mamba
one state step per token

=
Depth

Mamba, DeltaNet, RWKV-7…
★ ours

Nonlinear update
so it can pass the cup test

+
Step

Beside attention
attention stays as it is
Depth + step

+
27

### Notes:
On the paper's map, our model recurs sideways, one step per token. [click] So it lands in the same cell as Mamba, DeltaNet and RWKV-7. [click] Same type of recurrence as Mamba. [click] But two differences: our update is nonlinear, which is what lets it pass the cup test, and it runs beside attention as an add-on rather than replacing it. The paper argues attention also makes the recurrence easier to train; in our runs it also let the model get by without a lasting state, unless we added the state loss. [click] It also touches three of the paper's directions, loosely: it's a recurrent-plus-attention hybrid, it uses a training objective for the state, and in our second test we add the recurrence to an already-pretrained GPT-2.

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
Test 1: trained on 32 swaps, still correct at 2048
Small models trained from scratch (width 128). Accuracy on fresh random test sequences.

### Chart

| Category | Transformer (8 layers) | Ours, naive training | Ours + state loss | Ours + state loss + warm-up |
|---|---|---|---|---|
| 1–32 (train) | 0.997 | 1.0 | 1.0 | 1.0 |
| 33–64 | 0.361 | 0.448 | 1.0 | 1.0 |
| 65–128 | 0.008 | 0.058 | 0.999 | 1.0 |
| 129–256 | 0.008 | 0.015 | 0.968 | 1.0 |
| 257–512 | 0.009 | 0.01 | 0.916 | 1.0 |
input: one swap per token
…
1↔3
2↔5
1↔4
512 - 2048: still 1.000
output after every token: where each cup is

(1 of 120 orders)
train 32 swaps   test up to 2048
28

### Notes:
Test one: the cup task itself, with small models trained from scratch. On the left, what the model sees: one swap per token, by place. After every token it must say where each cup is, one of 120 orders. We train on 32 swaps and test on fresh random sequences up to 2048 swaps long, never seen in training. [click] Gray: an 8-layer transformer, near-perfect inside the training length, then it falls to chance. Amber: our model, 4 layers plus the GRU, trained naively: the same collapse. Light green: with the state loss, 0.92. That's an average of three perfect seeds and three that drift to 0.75 to 0.88. Dark green: state loss plus warm-up, 1.000 at every position. [click] It stays at 1.000 from 1025 to 2048, 64 times the training length. We didn't test beyond 2048. Two honest notes. First, a GRU alone with the same state loss also gets 1.000 up to 512, so on this task the recurrent cell does the tracking; keeping attention matters for tests 2 and 3. Second, the transformer was only trained up to 32, so its failure here is a failure to generalize in length; this test doesn't directly measure the depth limit.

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
Test 2: added to GPT-2(Pretrained Model)
Pretrained GPT-2 small (124M) + our state, then fine-tuned. Trained on 1-16 swaps.

“Cups: A B C D E. swap 1  3. swap 2  5. Answer: C E A D B”

### Chart

| Category | GPT-2, no state (trained 3× longer) | GPT-2 + our state |
|---|---|---|
| 8 | 1.0 | 1.0 |
| 16 | 0.95 | 1.0 |
| 32 | 0.009 | 1.0 |
| 64 | 0.007 | 1.0 |
| 128 | 0.001 | 1.0 |
perplexity (GPT-2 fine-tuned the same 6000 steps: 19.6)

18.4

29

### Notes:
Test two follows the paper's last direction: can we add recurrence to an already-pretrained model? We took pretrained GPT-2 small, 124 million parameters, and added the GRU state. Its projection starts at zero, so at the start the model is just GPT-2. We first train the state with GPT-2 frozen, then fine-tune everything on WikiText mixed with cup puzzles written as text, with 1 to 16 swaps. In the prompt, letters are cups and numbers are places. [click] The control is plain GPT-2 fine-tuned on the same mix, with the same state labels read off its last layer, trained three times longer. It learns the training range, then collapses. Ours stays at 1.00. [click] At 128 swaps, 8 times the training range, ours gets 1.00 on fresh test puzzles. [click] WikiText test perplexity is 18.4, versus 19.6 for GPT-2 fine-tuned the same way for the same number of steps. On LAMBADA and HellaSwag it matches that control. [click] And a probe on the state reads the exact cup order even at 128 swaps, so the state itself stays right. We should mention: this is the best of four state-loss variants, 2 seeds each, chosen on these same test puzzles. The others get 0.62 to 0.99 at 128 swaps.

<!-- Slide number: 30 -->
OUR EXTENSION
THE PAPER
The problem
Why
Workarounds
Recurrence
Directions
Our idea
Our results
Test 3: one model learns language and cups together
Trained from scratch on children's stories + cup puzzles (length 32). 6 layers, width 384.

### Chart: cup test accuracy at 1025–2048 swaps (64×)

| Category | Cups at 1025–2048 |
|---|---|
| Transformer (best cup-loss weight) | 0.008 |
| Ground-State | 0.994 |

### Chart: language: validation perplexity (lower = better)

| Category | Perplexity |
|---|---|
| Transformer (best cup-loss weight) | 3.77 |
| Ground-State | 3.72 |
| Transformer, stories only | 3.69 |Same language quality, better state tracking
30

### Notes:
Test three is the hardest: one model, trained from scratch on children's stories and the cup task at the same time. [click] At 1025 to 2048 swaps, 64 times the training length, the best transformer is at chance, 0.008, and ours gets 0.994. [click] On language they're about the same: validation perplexity 3.77 for the transformer and 3.72 for ours. A transformer trained on the stories alone gets 3.69. For the transformer we picked the cup-loss weight with the best perplexity that still learns the cups at length 32. [click] Same language quality, but only ours tracks the cups. At no cup-loss weight we tried did the transformer generalize beyond length 32.

<!-- Slide number: 31 -->
THE PAPER
OUR EXTENSION
The problem
Why
Workarounds
Recurrence
Directions
Our idea
Our results
Limits of our method

The state loss needs labels
a label for every intermediate state, real text has none

Small scale
up to ~127M parameters, 2 - 6 seeds per setting

![preencoded.png](b1_1648.jpg)

![preencoded.png](b2_1652.jpg)

Language: no gain
perplexity about the same as a transformer

GRU is sequential
so training is slower

![preencoded.png](b3_1656.jpg)

![preencoded.png](b4_1660.jpg)
31

### Notes:
The limits of what we did. [click] The state loss needs a label for every intermediate state. In tests 1 and 3 those are the task's own labels; in test 2 we add a label after every swap, and the control gets them too. Real text doesn't come with state labels. [click] The scale is small: up to GPT-2 small plus our cell, about 127 million parameters, and 2 to 6 seeds per setting. [click] On language modeling there's no gain: perplexity is about the same. [click] And the GRU runs sequentially, so training is slower. Backup for questions, on why we trust the perfect scores: test sequences are fresh and random; evaluation is causal and the state head isn't used at test time; a probe reads the exact cup order from the state; controls trained on the same labels fail; and weaker versions of our recipe do degrade. The cup task is a finite-state machine, and the state loss trains the GRU to be that machine, which is why it generalizes to any length.

<!-- Slide number: 32 -->
Takeaways
In a standard transformer, information only flows up, so the state runs out of depth. The fix is the right kind of recurrence.
The paper
Ours
A small recurrent state fed into the bottom layer, plus a state loss.
Next
State losses without labels, larger scale.

### Notes:
To wrap up. [click] The paper: in a standard transformer, information only flows up, so a running state climbs the stack and runs out of depth. Chain-of-thought patches it; the real fix is recurrence, of the right kind, with an expressive update. [click] Our extension: put a small recurrent state at the bottom of the network and train it directly. We get near-perfect state tracking far beyond the training length, 64 times on the synthetic task and inside a language model trained from scratch, and 8 times inside a pretrained GPT-2, at almost no cost in perplexity. [click] Next steps: state objectives that don't need labels, larger scale, and a head-to-head comparison with DeltaNet and RWKV-7.

<!-- Slide number: 33 -->

Thank you!

Questions?

Maximilian Bershtman & Shir Ben Meir

### Notes:
Thank you, we're happy to take questions.
