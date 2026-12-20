# Gamma-Brain on Bench2Dex

**Gamma-Brain** is a vision-only multi-task world action model developed by **Gamma Robotics & TeleAI**.

## Entry

- **Policy ID:** `Gamma-Brain`
- **Contributor:** Gamma Robotics & TeleAI
- **Inputs:** Three RGB views (head stereo-left + two wrists), joint proprioception, and task instruction (**vision-only, no tactile observations**, `usesTactile: false`).
- **Checkpoints:** Single shared multi-task checkpoint evaluated across all 26 task-embodiment settings and all 4 channels (`usesPerTaskCheckpoints: false`).

## Evaluation

- **Protocol:** Bench2Dex commit `3daaca9`, 26 tasks × 4 channels (`None`, `Equi.`, `Inv.`, `Full`) × 50 episodes (5,200 episodes total), using official seeds, anchors, `unseen` generalization split, execution step budget, and `reach_and_stop` metrics.
- **Runtime & logs:** Evaluated with unmodified official rendering. Each task-channel pair contains one complete 50-episode run (including all failures), merged in `episode_index` order with native `summary.json` regenerated. Private absolute asset paths in `per_episode.jsonl` were rewritten to relative `dex2bench_dataset/...` paths while preserving all native fields, units, and metrics.

## Results

| Metric | None | Equi. | Inv. | Full | Overall (4-ch Mean) |
| --- | ---: | ---: | ---: | ---: | ---: |
| **SR (%)** | 65.92 | 58.46 | 63.92 | 67.38 | **63.92** |
| **LSCR (%)** | 83.62 | 77.16 | 80.98 | 81.73 | **80.87** |
| **Efficiency** | — | — | — | — | **0.9684** |
| **Score** | — | — | — | — | **74.84** |

Score = `0.45 × SR + 0.45 × LSCR + 10 × Eff.` (task macro mean). Full per-task and per-channel results are in `leaderboard_Gamma-Brain.json`; sanitized native evaluation logs are archived under `per_task_eval/<task>/<channel>/`.
