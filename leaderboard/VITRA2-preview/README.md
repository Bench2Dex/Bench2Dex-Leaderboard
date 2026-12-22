# VITRA2-preview

VITRA2-preview is a vision-language-action policy from Microsoft. One checkpoint covers all 26 Bench2Dex tasks. It uses overhead and wrist RGB images, camera calibration, robot proprioception, and language instructions. No tactile observations were used during training or evaluation.

**Code and model weights will be released soon.**

## Bench2Dex results

| Score | SR | LSCR | Efficiency | Episodes |
| ---: | ---: | ---: | ---: | ---: |
| **68.68** | 56.96% | 74.84% | 0.9372 | 5,200 |

We evaluated 50 episodes per task and channel (None, Equi., Inv., Full) using the [Bench2Dex](https://github.com/Bench2Dex/Bench2Dex/commit/1adaa1be0bb462dd3d4425110cdd614b933992c9) reference seeds and step budgets.

## Evaluation

The policy predicts 32 actions and executes 16 at 20 Hz before replanning.
