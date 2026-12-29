# torch versi baru ngapus torch.jit.script, VoxCPM masih manggil itu
import torch
if not hasattr(torch.jit, "script"):
    torch.jit.script = lambda f=None, *a, **k: f
