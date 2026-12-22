# Paidex 4B · Bench2Dex

**Primotion** · [Code](https://github.com/sy-liang123/PaiDex-Bench2Dex) · [Weights](https://huggingface.co/lsy2021/PaiDex-Bench2Dex)

Paidex 4B is a vision-language-action model for dexterous bimanual manipulation across robot embodiments. **A single checkpoint covers all 26 Bench2Dex tasks and 12 arm–hand combinations.**

## Model architecture

Paidex 4B uses a Qwen3.5-4B backbone to combine language instructions and robot joint states with three RGB views from the left camera of the head-mounted stereo pair and the two wrist cameras. A shared action expert reads features from multiple backbone layers and uses flow matching to predict wrist motion and finger joint targets for the next 32 control steps.

We jointly fine-tuned the model on all 26 tasks for 30,000 steps using 2,600 Bench2Dex demonstrations.

## Cross-embodiment control

**A shared representation for wrist motion.** The model predicts changes in each wrist’s position and orientation relative to its current pose. An inverse kinematics solver for each arm converts these targets into joint commands.

**Lightweight adapters for different hands.** A Panda arm equipped with an Allegro hand uses the same backbone and action expert as a Panda arm equipped with an Orca hand. The model selects adapters for each arm–hand combination to refine the input state and hand actions. It masks out joint dimensions that the hand does not use.

## Recorded results

| Scope | Successful episodes | SR | LSCR | Efficiency | Score |
| --- | ---: | ---: | ---: | ---: | ---: |
| All 26 tasks | 3,212 / 5,200 | 61.7692% | 77.6625% | 0.957185 | 72.3161 |

## Evaluation protocol

We used 256 × 256 RGB images and no tactile observations. Each prediction used ten denoising steps. The simulator ran at 60 Hz and the controller at 20 Hz. Each task had 50 episodes in each of four channels (None, Equi., Inv., and Full).

The [results JSON](leaderboard_paidex-4b-256-30k.json) describes how interrupted episodes were handled in `evaluation.protocol.protocolChanges`.

### Bench2Dex runner

We evaluated Paidex 4B with `guard_run_policy.py`, a customized version of the Bench2Dex [`run_policy.py` runner at `d3daaec`](https://github.com/Bench2Dex/Bench2Dex/blob/d3daaecac724929c200add034aa38b6fd50bbc16/run_policy.py). This revision identifies the upstream runner file. The exact repository checkout could not be verified.

- Archived runner SHA-256: `fdc1db391c5099221740732f3633e86ab8e7dd13949ec7bb902bfbcda9ddc61b`
- Metric schema: `core-v1.8-policy-step-query-split`

### Replanning by task

Each policy query predicts 32 control steps. The last column gives the number of control steps executed before the next query. Each sequence restarts at the beginning of every episode and repeats its final value. For example, `1 → 2 → 4 → 16` means that the controller executes 1 step from the first prediction, 2 from the next, 4 from the third, then 16 from each subsequent prediction. At 20 Hz, each control step spans 3 physics steps. The same schedule applies in all four channels.

| Task | Maximum physics steps per episode | Control steps per query |
| --- | ---: | --- |
| 03 | 3246 | 1 → 2 → 4 → 16 |
| 06 | 1920 | 1 → 2 → 4 → 16 |
| 07 | 1806 | 1 → 2 → 4 → 16 |
| 08 | 3432 | 1 → 2 → 4 → 16 |
| 09 | 1926 | 1 → 2 → 4 → 16 |
| 12 | 3447 | 1 → 2 → 4 → 16 |
| 21 | 2481 | 1 → 2 → 4 → 16 |
| 22 | 2043 | 24 |
| 24 | 4626 | 1 → 2 → 4 → 16 |
| 26 | 2613 | 16 |
| 27 | 3570 | 1 → 2 → 4 → 16 |
| 32 | 2556 | 8 |
| 34 | 3240 | 1 → 2 → 4 → 16 |
| 42 | 2004 | 1 → 2 → 4 → 16 |
| 43 | 4125 | 1 → 2 → 4 → 16 |
| 44 | 3183 | 1 → 2 → 4 → 16 |
| 51 | 3069 | 1 → 2 → 4 → 16 |
| 60 | 2985 | 1 → 2 → 4 → 16 |
| 61 | 3102 | 1 → 2 → 4 → 16 |
| 62 | 3231 | 1 → 2 → 4 → 16 |
| 64 | 1995 | 1 → 2 → 4 → 16 |
| 67 | 2892 | 1 → 2 → 4 → 16 |
| 73 | 3639 | 1 → 2 → 4 → 16 |
| 76 | 2958 | 1 → 2 → 4 → 16 |
| 79 | 2043 | 32 |
| 80 | 1779 | 32 |

## Log preparation

The four channels each contain 50 final records per task. The evaluation used 320 shards. We merged the shards in episode-index order with the [official merger](https://github.com/Bench2Dex/Bench2Dex/blob/cb534c1f297d3f10c4e2c9573af3af4aae9243a1/tools/merge_eval_chunks.py) and regenerated summaries with the Bench2Dex results writer. No episode was removed or added during this merge.
