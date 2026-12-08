import torch
import torch.nn as nn
import torch.nn.functional as F


def rope_cache(T, head_dim, device, base=10000.0):
    inv = 1.0 / (base ** (torch.arange(0, head_dim, 2, device=device).float() / head_dim))
    ang = torch.outer(torch.arange(T, device=device).float(), inv)
    return ang.cos(), ang.sin()


def apply_rope(x, cos, sin):
    # x: (B, H, T, D)
    x1, x2 = x[..., 0::2], x[..., 1::2]
    out = torch.stack([x1 * cos - x2 * sin, x1 * sin + x2 * cos], dim=-1)
    return out.flatten(-2)


class Block(nn.Module):
    def __init__(self, d, n_heads, dropout=0.0):
        super().__init__()
        self.n_heads = n_heads
        self.ln1 = nn.LayerNorm(d)
        self.qkv = nn.Linear(d, 3 * d)
        self.out = nn.Linear(d, d)
        self.ln2 = nn.LayerNorm(d)
        self.mlp = nn.Sequential(nn.Linear(d, 4 * d), nn.GELU(), nn.Linear(4 * d, d))
        self.dropout = dropout

    def attn(self, x, cos, sin):
        B, T, d = x.shape
        q, k, v = self.qkv(x).view(B, T, 3, self.n_heads, d // self.n_heads).permute(2, 0, 3, 1, 4)
        q, k = apply_rope(q, cos, sin), apply_rope(k, cos, sin)
        y = F.scaled_dot_product_attention(q, k, v, is_causal=True,
                                           dropout_p=self.dropout if self.training else 0.0)
        return self.out(y.transpose(1, 2).reshape(B, T, d))

    def forward(self, x, cos, sin, attn_on=True):
        if attn_on:
            x = x + self.attn(self.ln1(x), cos, sin)
        return x + self.mlp(self.ln2(x))


class StateTransformer(nn.Module):
    """Causal RoPE transformer, optionally with a GRU running alongside.

    With use_gru: s_t = GRU(s_{t-1}, emb(x_t)) and the transformer input is emb(x_t) + W s_t.
    attn_on=False skips every attention sublayer (used for DAT phase 1 and the GRU-only model).
    """

    def __init__(self, vocab, n_out, d=128, n_layers=4, n_heads=4, use_gru=False, d_state=128,
                 zero_init_proj=False, dropout=0.0):
        super().__init__()
        self.emb = nn.Embedding(vocab, d)
        self.use_gru = use_gru
        if use_gru:
            self.gru = nn.GRU(d, d_state, batch_first=True)
            self.state_proj = nn.Linear(d_state, d)
            if zero_init_proj:
                nn.init.zeros_(self.state_proj.weight)
                nn.init.zeros_(self.state_proj.bias)
        self.blocks = nn.ModuleList([Block(d, n_heads, dropout) for _ in range(n_layers)])
        self.ln_f = nn.LayerNorm(d)
        self.head = nn.Linear(d, n_out)
        self.head_dim = d // n_heads

    def forward(self, x, attn_on=True, zero_state=False, return_state=False):
        T = x.size(1)
        h = self.emb(x)
        s = None
        if self.use_gru:
            s, _ = self.gru(h)
            if zero_state:
                s = torch.zeros_like(s)
            h = h + self.state_proj(s)
        cos, sin = rope_cache(T, self.head_dim, x.device)
        for blk in self.blocks:
            h = blk(h, cos, sin, attn_on)
        logits = self.head(self.ln_f(h))
        return (logits, s) if return_state else logits


def n_params(model):
    return sum(p.numel() for p in model.parameters())
