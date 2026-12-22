# Paidex 4B · Bench2Dex

[Code](https://github.com/sy-liang123/PaiDex-Bench2Dex) · [Weights](https://huggingface.co/lsy2021/PaiDex-Bench2Dex)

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

| Task | Maximum physics steps per episode |
| --- | ---: |
| 03 | 3246 |
| 06 | 1920 |
| 07 | 1806 |
| 08 | 3432 |
| 09 | 1926 |
| 12 | 3447 |
| 21 | 2481 |
| 22 | 2043 |
| 24 | 4626 |
| 26 | 2613 |
| 27 | 3570 |
| 32 | 2556 |
| 34 | 3240 |
| 42 | 2004 |
| 43 | 4125 |
| 44 | 3183 |
| 51 | 3069 |
| 60 | 2985 |
| 61 | 3102 |
| 62 | 3231 |
| 64 | 1995 |
| 67 | 2892 |
| 73 | 3639 |
| 76 | 2958 |
| 79 | 2043 |
| 80 | 1779 |

## Log preparation

The four channels each contain 50 final records per task. The evaluation used 320 shards. We merged the shards in episode-index order with the [official merger](https://github.com/Bench2Dex/Bench2Dex/blob/cb534c1f297d3f10c4e2c9573af3af4aae9243a1/tools/merge_eval_chunks.py) and regenerated summaries with the Bench2Dex results writer. No episode was removed or added during this merge.
