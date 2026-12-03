# IsoVLA-1 on Bench2Dex

**IsoVLA-1** is a Vision-Language-Action (VLA) policy post-trained by [Isotopic AI](https://isotopicai.com) via Closed-Loop Verifier Refinement (CLVR) on an unmodified GR00T N1.7-3B architecture (`usesTactile = false`).

Project page: https://isotopicai.com/isovla-1/ (paper, code, and weights coming soon)

## Entry

- Policy ID: `isovla-1` (`IsoVLA-1`)
- Inputs: RGB camera views (four views on 24 tasks; left stereo + two wrists on Tasks 26 and 32), robot proprioception, and the unmodified scene task instruction.
- Checkpoints: one post-trained checkpoint per task (no unmodified baseline checkpoints); selected on held-out development seeds disjoint from official evaluation seeds, with all four channels of a task evaluated from the identical checkpoint.

## Evaluation

- 26 task-embodiment settings, four channels (`None`, `Equi.`, `Inv.`, `Full`), 50 episodes per task and channel (5,200 episodes, 0 episode errors).
- Bench2Dex runner: [`Bench2Dex/Bench2Dex`](https://github.com/Bench2Dex/Bench2Dex/commit/05d3657eb5075f288433b8f6aec2751ac620dc6c) commit `05d3657eb5075f288433b8f6aec2751ac620dc6c`, evaluated via `run_policy.py --policy-type REMOTE --active-dof` with official seeds, `script/eval_budget.sh` step budgets, `warmup_steps = 60`, and `reach_and_stop` (60 Hz physics / 20 Hz control).
- GR00T N1.7 inference server: Bench2Dex's remote socket server `script/policy_model_server.py` (`script.policy_sessions.load_policy_session` loading `policy/<adapter>/deploy_policy.py` with `get_model`, `encode_obs`, `get_action`, and `reset_model`, returning `execute_steps = 16` actions per query in runtime active-DOF joint order):
  - 24 tasks (all except `26` and `32`): checkpoints in the released `gr00t_n17` layout loaded via `policy_ckpt/_n17_runtime/loader.py` (`load_policy`) from [`Bench2Dex/policy_ckpt`](https://huggingface.co/Bench2Dex/policy_ckpt/blob/main/_n17_runtime/loader.py), bundling [`NVIDIA/Isaac-GR00T`](https://github.com/NVIDIA/Isaac-GR00T) commit `23ace64f17aa5015259b8609d371eb61a357c776` (`nvidia/Cosmos-Reason2-2B` backbone; four `480x640` RGB views, single-frame `[0]`, 16-step action chunk).
  - Tasks `26` and `32` (`multi_iiwa7_with_sharpa`): checkpoints loaded via `gr00t.policy.gr00t_policy.Gr00tPolicy` from [`NVIDIA/Isaac-GR00T`](https://github.com/NVIDIA/Isaac-GR00T) commit `944fe70c4fd54e3fcb80a7d7258a328f9c061176` (`cam_stereo_left` + two wrist RGB views at `320x240`, `[t-20, t]` frame history via `update_after_action`, first 16 steps executed per 40-step chunk).
- Runtime batching: each simulator process runs 5 consecutive episodes (50 = 10 processes); per-episode rows are merged in episode order and `summary.json` is written with `benchmark.results.write_summary_files` at `05d3657eb5075f288433b8f6aec2751ac620dc6c`.

## Results

| Policy | Episodes | Stable successes | SR | LSCR | Efficiency | Score |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| IsoVLA-1 | 5,200 | 1,786 | 34.35% | 57.43% | 0.9365 | 50.66 |

Per-task and per-channel numbers are in `leaderboard_isovla-1.json`; sanitized native per-episode logs are under `per_task_eval/<task>/<channel>/`.
