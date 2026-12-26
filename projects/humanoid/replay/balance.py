"""Exploratory second environment. Collect time to termination and inspect saved length metadata."""

import base64
import csv
import sys
import json
import zipfile
import pickletools
from pathlib import Path
import gymnasium as gym
import numpy as np
import torch
from evaluate import actor


def lengths(path):
    # Read literal integer opcodes. No pickle object is reconstructed.
    with zipfile.ZipFile(path) as model:
        log = json.loads(model.read("data"))["ep_info_buffer"][":serialized:"]
    values = [
        x
        for op, x, _ in pickletools.genops(base64.b64decode(log))
        if op.name in ("BININT1", "BININT2", "BININT")
    ]
    assert values[0] == len(values) - 1 == 100
    return values[1:]


@torch.inference_mode()
def run(paths):
    torch.set_num_threads(1)
    env = gym.make("Humanoid-v4")
    try:
        with open("balance.csv", "w", newline="") as f:
            out = csv.writer(f, lineterminator="\n")
            out.writerow(
                [
                    "label",
                    "steps",
                    "reset_seed",
                    "duration",
                    "return",
                    "terminated",
                    "log_min",
                    "log_median",
                    "log_max",
                ]
            )
            for p in [None, *paths]:
                label = int(p.stem.split("_")[1]) if p else 0
                steps, net = actor(p) if p else (0, None)
                saved = lengths(p) if p else None
                log = [min(saved), np.median(saved), max(saved)] if p else ["", "", ""]
                durations = []
                for seed in range(20):
                    x, _ = env.reset(seed=seed)
                    total = 0
                    for t in range(1, 1001):
                        action = (
                            np.zeros(17)
                            if net is None
                            else net(torch.as_tensor(x, dtype=torch.float32)).numpy()
                        )
                        x, r, term, trunc, _ = env.step(
                            action.clip(env.action_space.low, env.action_space.high)
                        )
                        total += r
                        if term or trunc:
                            break
                    durations.append(t)
                    out.writerow(
                        [label, steps, seed, t, round(total, 4), int(term), *log]
                    )
                print(
                    steps,
                    log,
                    min(durations),
                    np.median(durations),
                    max(durations),
                    flush=True,
                )
    finally:
        env.close()


if __name__ == "__main__":
    run(
        sorted(
            Path(sys.argv[1]).glob("PPO_*.zip"), key=lambda p: int(p.stem.split("_")[1])
        )
    )
