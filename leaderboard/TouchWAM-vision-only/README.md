# TouchWAM-vision-only on Bench2Dex

**TouchWAM** is a world action model by [Phanes AI](https://github.com/PhanesAI).
Project page: https://phanesai.github.io/TouchWAM/

## Entry

- Policy ID: `TouchWAM-vision-only`
- Inputs: three RGB views (head + two wrists), proprioception and the task instruction. No tactile input.
- Checkpoints: task-specific checkpoints; all four channels of a task are evaluated with the same checkpoint.

## Evaluation

- 26 task-embodiment settings, four channels (None, Equi., Inv., Full), 50 episodes per task and channel (5,200 episodes).
- Official Bench2Dex seeds, anchors, execution-step budget and success / stage metrics of Bench2Dex commit `1adaa1b`.
- Runtime notes: an accelerated runtime that is otherwise output-equivalent to Bench2Dex. Camera images are rendered and
  sent to the policy at action-chunk boundaries, where the policy replans (16 actions per chunk). Each simulator process
  runs 10 consecutive episodes; the per-episode rows are merged in episode order and `summary.json` is written with
  `benchmark.results.write_summary_files` of the stated commit.

## Results

| | SR | LSCR | Efficiency | Score |
|---|---|---|---|---|
| TouchWAM-vision-only | 63.87 | 81.16 | 0.949 | 74.75 |

Score = 0.45 SR + 0.45 LSCR + 10 Efficiency (task means). Per-task and per-channel numbers are in
`leaderboard_TouchWAM-vision-only.json`; the native per-episode logs are under `per_task_eval/<task>/<channel>/`.
