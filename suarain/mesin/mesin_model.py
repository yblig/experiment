import os
def lokasi():
    m = os.environ.get("SUARAIN_MODEL", "openbmb/VoxCPM2")
    if os.path.isdir(m): return m
    from huggingface_hub import snapshot_download
    return snapshot_download(m)
