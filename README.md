# Aibo Ge · Data Science & Engineering

[Portfolio](https://albert7519.github.io/) · [中文版](https://albert7519.github.io/zh/) · [Project index](https://albert7519.github.io/archive/)

This is a static portfolio. The terrain, torus knot and interference pattern in [field.js](field.js) are drawn on a canvas. The experiments run in the browser with embedded simulation results or generated examples. Fonts, diagrams, styles and scripts are served from this repository.

## Five reproducible experiments

| Try it | Reproduce it |
| --- | --- |
| [Strategy selection](https://albert7519.github.io/projects/financial-ml/) | [Financial ML Lab](https://github.com/Albert7519/financial-ml-lab) |
| [Sampling a repeating pattern](https://albert7519.github.io/projects/tile-coverage/) | [Tile Coverage Lab](https://github.com/Albert7519/tile-coverage-lab) |
| [Comparing synthetic images](https://albert7519.github.io/projects/sonovision/) | [SonoVision](https://github.com/Albert7519/sonovision-review) |
| [Restocking a fresh-food counter](https://albert7519.github.io/projects/retail/) | [Retail Decision Studio](https://github.com/Albert7519/retail-decision-studio) |
| [Model rankings across splits](https://albert7519.github.io/projects/model-selection/) | [Split Stability Lab](https://github.com/Albert7519/split-stability-lab) |

## What you can verify

Each case opens with a static figure that survives a failed data request. The English and Chinese views share [one plotting script](evidence.js) and the same study files. The five repositories above contain the full experiments. The smaller interactive demos at the end of those pages have separate assumptions and datasets.

| Additional study | Evidence and limits |
| --- | --- |
| [A multi-page invoice](https://albert7519.github.io/projects/document-extraction/) | [Reconciliation proposal](projects/document-extraction/reconcile.js) for synthetic page records. This runs after extraction and has no OCR endpoint. |
| [MuJoCo policy replay](https://albert7519.github.io/projects/humanoid/) | [220 floor starts](projects/humanoid/replay/episodes.csv) and [220 standing starts](projects/humanoid/replay/balance.csv). The original training environment is uncertain. |
| [Disclosure dates](https://albert7519.github.io/projects/index-ownership/) | [144 NPORT-P records](projects/index-ownership/series.json). Each row gives an accession, series, report date, filing date and gap in days. The older two-fund pilot has a different sample. |
| [Temporal validation](https://albert7519.github.io/projects/temporal-validation/) | [Three summaries](projects/temporal-validation/series.json), in A, B, C order. The archive check uses 37 overlapping windows per rule. Only aggregate scores are included. |
| [Quadrotor ground station](https://albert7519.github.io/projects/quadrotor/) | [Two lines of example bytes](projects/quadrotor/bytes.js) under different read sizes. The protocol is fictional. |
| [Spreadsheet matching](https://albert7519.github.io/projects/excel-matching/) | Two import orders for invented product codes, traced through the reference lookup. |
| [Campus utility](https://albert7519.github.io/projects/campus-network/) | A schedule calculation under a late event. The exercise changes no network settings. |

### Recheck a result

Run `node --test` with Node 22 in the site root. The tests check the experiment summaries, file links for the twelve studies, the filing-date arithmetic, both replay tables, byte framing and the review logic. No network connection or model weights are needed.

For the zero-action baseline, use Python 3.12 in a fresh environment and install [these dependencies](projects/humanoid/replay/requirements.txt). From an empty scratch directory, run `python /path/to/replay/evaluate.py` and `python /path/to/replay/balance.py .`. Both programs write CSV files to the working directory. To check a compatible policy, pass a local directory of trusted `PPO_<label>.zip` files to either script. The original model files are private. A different training run will produce different trajectories.

The answer to the stand-up question can be checked without loading a policy. The largest `peak_z` in the floor-start CSV rounds to 0.151 metres. Group the standing-start CSV by `steps` and pair the first and last learned policies by `reset_seed`. The median of the twenty differences in `duration` is two steps.

## Local development

From the repository root, run `python3 -m http.server 8080 --bind localhost` and open `http://localhost:8080/`. There is no build step. Each project has an English page under `projects/` and a corresponding Chinese page under `zh/projects/`. The site uses root-relative asset paths for GitHub Pages.

The interactive editions and website were developed with AI assistance. Each project describes its assumptions, original contributions and limitations. Font licenses are included in [assets/fonts](assets/fonts/).
