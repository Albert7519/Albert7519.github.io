"""Reproduce the project's illustrative zero-skill strategy-selection experiment.

Run with Python 3 and NumPy: python selection_experiment.py
Each trial has two consecutive, independent 252-return samples. All candidates
draw iid N(0, 1) returns with zero risk-free rate. Candidate pools are nested.
Select the largest training Sharpe ratio, then score that same candidate on test.
"""
import json

import numpy as np


def annual_sharpe(returns):
    return np.sqrt(252) * returns.mean(axis=2) / returns.std(axis=2, ddof=1)


def run():
    rng = np.random.Generator(np.random.PCG64(20261203))
    pools = (1, 4, 16, 64)
    trials = 2048
    batch_size = 32
    samples = {size: [] for size in pools}
    for _ in range(trials // batch_size):
        shape = (batch_size, max(pools), 252)
        train = annual_sharpe(rng.standard_normal(shape))
        test = annual_sharpe(rng.standard_normal(shape))
        for size in pools:
            winner = train[:, :size].argmax(axis=1)
            row = np.arange(batch_size)
            samples[size].append(np.column_stack((train[row, winner], test[row, winner])))

    result = []
    for size, blocks in samples.items():
        scores = np.concatenate(blocks)
        mean = scores.mean(axis=0)
        se = scores.std(axis=0, ddof=1) / np.sqrt(trials)
        result.append({
            "candidates": size,
            "mean_training_sharpe": round(float(mean[0]), 5),
            "mean_test_sharpe": round(float(mean[1]), 5),
            "training_mc_se": round(float(se[0]), 5),
            "test_mc_se": round(float(se[1]), 5),
        })
    return result


if __name__ == "__main__":
    print(json.dumps(run(), indent=2))
