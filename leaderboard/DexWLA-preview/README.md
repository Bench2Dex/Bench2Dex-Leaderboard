# DexWLA-preview on Bench2Dex

**DexWLA-preview** is a vision-only (`usesTactile = false`) vision-language-action model (`VLA`) for bimanual dexterous manipulation submitted by [Sharpa](https://www.sharpa.com/).

## Entry

- **Policy ID:** `DexWLA-preview` (`DexWLA`, `preview`)
- **Type:** `VLA`
- **Contributor:** [Sharpa](https://www.sharpa.com/)
- **Inputs:** Three RGB views (head + two wrists), proprioception, and task instruction (`usesTactile = false`)
- **Checkpoints:** Single-task (`usesPerTaskCheckpoints = true`); all four evaluation channels of each task are evaluated with the same task-specific checkpoint.

## Evaluation Protocol

- **Coverage:** 26 standard Bench2Dex tasks across all four channels (`None`, `Equi.`, `Inv.`, `Full`), 50 episodes per task/channel (5,200 episodes total, 0 episode errors).
- **Benchmark Commit:** [`Bench2Dex/Bench2Dex`](https://github.com/Bench2Dex/Bench2Dex/commit/3daaca988d26e8f0fabe29876757eed8e91d5a5e) (`3daaca988d26e8f0fabe29876757eed8e91d5a5e`).
- **Simulation & Control:** `reach_and_stop` protocol, 60 Hz physics / 20 Hz control, step budget `ceil(1.5 × expert_time_step / 3) × 3` physics steps (`script/eval_budget.sh` defaults from `scenes/*.yaml` `expert_time_step`).
- **Seeds & Anchors:** Official `run_policy.py` task seeds (`base_seed = 100000000 + task_id × 100000` for `None`/`Equi.`/`Inv.`, `200000000 + task_id × 100000` for `Full`, `episode_seed = base_seed + episode_index - 1`); `None`/`Equi.`/`Inv.` are anchored to official raw episodes (`main` 0..24 + `_1` 25..49), while `Full` samples unseen initial states without anchors.
- **Runtime Batching:** Evaluated with `run_policy.py --policy-type REMOTE` (action chunk `H = 4`). Each 50-episode channel runs as 5 × 10-episode processes (`start_episode` 1, 11, 21, 31, 41), merged in `episode_index` order `1..50` with `summary.json` generated via `benchmark.results.write_summary_files` at commit `3daaca98`.

## Results

| Policy | Episodes | Stable Successes | None SR | Equi. SR | Inv. SR | Full SR | Mean SR | Mean LSCR | Efficiency | Score |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| DexWLA-preview | 5,200 | 3,476 | 71.46% | 58.62% | 69.00% | 68.31% | 66.85% | 80.02% | 0.9461 | 75.55 |

Per-task and per-channel results are recorded in `leaderboard_DexWLA-preview.json`. The accompanying [Hugging Face submission](https://huggingface.co/datasets/Bench2Dex/Leaderboard) includes sanitized native evaluation logs (`per_episode.jsonl` and `summary.json`) under `DexWLA-preview/per_task_eval/<task>/<channel>/`.
