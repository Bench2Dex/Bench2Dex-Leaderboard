# IsoVLA-1 on Bench2Dex

**IsoVLA-1** is a Vision-Language-Action (VLA) policy post-trained by [Isotopic AI](https://isotopicai.com) via Closed-Loop Verifier Refinement (CLVR) on an unmodified GR00T N1.7-3B architecture (`usesTactile = false`).

Project page: https://isotopicai.com/isovla-1/ (paper, code, and weights coming soon)

## Entry

- Policy ID: `isovla-1` (`IsoVLA-1`, `GR00T-N1.7 / CLVR`)
- Inputs: four RGB camera views (stereo head + two wrists), robot proprioception, and the unmodified scene task instruction.
- Checkpoints: one post-trained checkpoint per task (no unmodified baseline checkpoints); selected on held-out development seeds disjoint from official evaluation seeds, with all four channels of a task evaluated from the identical checkpoint.

## Evaluation

- 26 task-embodiment settings, four channels (`None`, `Equi.`, `Inv.`, `Full`), 50 episodes per task and channel (5,200 episodes, 0 episode errors).
- Official Bench2Dex seeds, execution-step budgets, and `reach_and_stop` protocol using the unmodified GR00T N1.7 policy server (`05d3657`).
- Runtime notes: each simulator process runs 5 consecutive episodes (50 = 10 processes); per-episode rows are merged in episode order and `summary.json` is written with `benchmark.results.write_summary_files`.

## Results

| Policy | Episodes | Stable successes | SR | LSCR | Efficiency | Score |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| IsoVLA-1 | 5,200 | 1,786 | 34.35% | 57.43% | 0.9365 | 50.66 |

Per-task and per-channel numbers are in `leaderboard_isovla-1.json`; sanitized native per-episode logs are under `per_task_eval/<task>/<channel>/`.
