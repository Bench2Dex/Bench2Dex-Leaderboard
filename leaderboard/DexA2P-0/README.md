# DexA2P-0 · Bench2Dex Task 73

**Author** · Weiqi Cao  
**Contributor** · [Institute of Trustworthy Embodied AI, Fudan University](https://teai.fudan.edu.cn/)

**DexA2P-0 solved 128 of 200 episodes (64.0%)** on Jigsaw Puzzle Assembly with two IIWA7 arms and Sharpa hands. This is a single-task Agent result with **privileged sensor inputs**. The controller uses simplified RGB-D images and a **PhysX contact-force proxy** for fingertip feedback. It does not use native TacMap. The other 25 benchmark settings are unreported.

## Results

| Channel | Stable successes | SR | LSCR | Eff. |
|---|---:|---:|---:|---:|
| None | 33/50 | 66.0% | 88.000% | 0.721815 |
| Equi. | 32/50 | 64.0% | 87.000% | 0.714732 |
| Inv. | 36/50 | 72.0% | 88.500% | 0.721398 |
| Full | 27/50 | 54.0% | 85.000% | 0.716817 |
| **Task 73** | **128/200** | **64.0%** | **87.125%** | **0.718860** |

SR is the fraction of episodes reaching stable success. LSCR averages the fraction of stages achieved at least once in each episode, including failures. The Task 73 row averages the four channel percentages equally. Efficiency pools successful episodes across channels and divides the expert reference of 2,426 physics steps by the mean steps to stable success. The task result carries no overall benchmark rank.

## How DexA2P-0 assembles the puzzle

DexA2P-0 stands for **Dexterous Agent-to-Policy at System 0**. The agent writes the policy ahead of time. During execution, the controller responds to visual and contact feedback at 20 Hz.

A coding agent developed a task-specific program that locates the pieces, moves a pair with both hands, then uses visual updates and contact feedback to align and press the pieces into place. The program repeats this sequence for the second pair. It uses joint positions, kinematics and joint limits to generate one 58-joint target per control cycle.

The small pilot used to select the controller shared some puzzle layouts with the evaluation. We froze the program before the 200-episode run. There was no weight training, learned policy checkpoint, DexS0 inference or online language-model call. The single-task designation refers to this frozen program.

## Privileged observations

- **Simplified RGB-D.** A custom renderer produces three calibrated 704 × 416 views from simulator puzzle poses, table height, robot joint positions and known meshes. It uses fixed colors and omits scene clutter. The controller uses piece and table estimates recovered from these pixels. Appearance changes in the native camera views are therefore only partially represented by this evaluation.
- **PhysX contact-force proxy.** For each of ten fingertip pads, the adapter sums the magnitudes of PhysX contact forces against the four movable pieces. It averages each signal over the previous three physics steps. The controller uses these values to adjust pressing and sliding.
- **Input metadata.** `usesTactile` is `false` because the controller uses no native tactile observations, including TacMap. `usesPrivilegedInputs` is `true` because both the simplified RGB-D views and the PhysX contact-force proxy rely on privileged simulator data. No model weights were trained.

## Evaluation and logs

The evaluation used [Bench2Dex at `fd90dcc`](https://github.com/Bench2Dex/Bench2Dex/tree/fd90dcc625b66c2e535a8b25bcf75bc81c7b080d) with a local adapter for controller loading, custom observations and trace collection. Bench2Dex created the scenes, applied the commands, checked success and wrote the original logs. The adapter retained native camera preflight and the first capture, then skipped unused native frames. Active-DOF filtering was disabled for full joint control.

Each episode used 60 warm-up physics steps, then up to 1,213 policy queries at 20 Hz and 3,639 physics steps at 60 Hz. Under `reach_and_stop`, the terminal condition had to hold for 0.5 seconds. The run used the benchmark's `unseen` split setting. Each channel contains indices 1–50. None, Equi. and Inv. use the benchmark anchors and base seed 107300000. Full uses base seed 207300000. Episode seeds increment by one from each base.

Two simulator interruptions occurred before the affected records were written. Each resumed with its original seed. All 200 completed records are included exactly once, including 72 failures and 49 episodes flagged by the robot constraint diagnostic. The diagnostic does not change the stable-success criterion.

The [results JSON](leaderboard_DexA2P-0.json) identifies each channel's run and log paths relative to `DexA2P-0/` in the [Bench2Dex log repository](https://huggingface.co/datasets/Bench2Dex/Leaderboard). Each channel contains the native `per_episode.jsonl` and `summary.json`. DexA2P-0 is the public name for this run. The original summaries retain the internal identifier recorded at evaluation time in `metadata.policy_name`. Sanitization replaced private asset path prefixes only. Recomputing all four summaries from the sanitized records reproduced every field.

Frozen controller SHA-256 is `bc21827575856627e680da7858a253e4044cd90190c20f76c434e2f283de4739`.
