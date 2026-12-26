"""Read local SB3 PPO default MLP policies without loading the pickled training environment.
Run with Python 3.12 and a directory of PPO_<label>.zip checkpoints as argument.
Outputs one row per start. The zero-action baseline also runs without any weights.
"""

import csv
import io
import json
import sys
import zipfile
from pathlib import Path

import gymnasium as gym
import numpy as np
import torch
from torch import nn


def actor(path):
    with zipfile.ZipFile(path) as model:
        meta = json.loads(model.read("data"))
        assert not meta["policy_kwargs"] and meta["n_steps"] == 2048
        weights = torch.load(
            io.BytesIO(model.read("policy.pth")), map_location="cpu", weights_only=True
        )
    net = nn.Sequential(
        nn.Linear(376, 64), nn.Tanh(), nn.Linear(64, 64), nn.Tanh(), nn.Linear(64, 17)
    )
    for i, name in zip(
        (0, 2, 4),
        ("mlp_extractor.policy_net.0", "mlp_extractor.policy_net.2", "action_net"),
    ):
        net[i].load_state_dict(
            {key: weights[f"{name}.{key}"] for key in ("weight", "bias")}
        )
    return meta["num_timesteps"], net.eval()


def longest(x, cutoff):
    gaps = np.flatnonzero(np.r_[True, x < cutoff, True])
    return int(np.diff(gaps).max() - 1)


@torch.inference_mode()
def evaluate(env, net, seed):
    obs, _ = env.reset(seed=seed)
    heights = []
    total = 0
    for _ in range(1000):
        action = (
            np.zeros(17)
            if net is None
            else net(torch.as_tensor(obs, dtype=torch.float32)).numpy()
        )
        obs, reward, terminated, truncated, _ = env.step(
            action.clip(env.action_space.low, env.action_space.high)
        )
        heights.append(float(env.unwrapped.data.qpos[2]))
        total += reward
        if terminated or truncated:
            break
    assert len(heights) == 1000 and np.isfinite(heights).all()
    h = np.asarray(heights)
    return [
        seed,
        round(total, 3),
        *[round(x, 6) for x in (h.mean(), h.max(), h[-200:].mean())],
        *[longest(h, t) for t in (0.8, 1.0, 1.2)],
        *np.round(h.reshape(20, 50).mean(1), 5),
    ]


def run(paths):
    torch.set_num_threads(1)
    env = gym.make("HumanoidStandup-v4")
    try:
        with open("episodes.csv", "w", newline="") as file:
            out = csv.writer(file, lineterminator="\n")
            out.writerow(
                [
                    "file_label",
                    "steps",
                    "reset_seed",
                    "return",
                    "mean_z",
                    "peak_z",
                    "last200_z",
                    "longest_080",
                    "longest_100",
                    "longest_120",
                    *[f"z_block_{i + 1}" for i in range(20)],
                ]
            )
            for path in [None, *paths]:
                label = int(path.stem.split("_")[1]) if path else 0
                steps, net = actor(path) if path else (0, None)
                rows = [evaluate(env, net, seed) for seed in range(20)]
                for row in rows:
                    out.writerow([label, steps, *row])
                file.flush()
                print(
                    label,
                    steps,
                    "median height",
                    np.median([r[2] for r in rows]),
                    flush=True,
                )
    finally:
        env.close()


if __name__ == "__main__":
    run(
        sorted(
            Path(sys.argv[1]).glob("PPO_*.zip"), key=lambda p: int(p.stem.split("_")[1])
        )
        if len(sys.argv) > 1
        else []
    )
