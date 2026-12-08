# DexMan (E2-QK, step 120k)

**Contributor:** Shanghai AI Lab ([Sage Robotics](https://github.com/Sage-PhysicalAI))

## Model
DexMan is a world action model fine-tuned from Cosmos 3. It jointly predicts future video, the action chunk, 3D point flow of the hand and manipulated objects, and the forward-kinematics hand keypoints (FK21) of both hands. A single multi-task checkpoint (120k steps) is shared across all 26 tasks; no per-task checkpoints are used.

Inference code and model weights will be open-sourced in the future.

## Inputs at evaluation
- **RGB:** head camera plus left and right wrist cameras, composed into one frame (head on top, wrists below).
- **Proprioception:** robot joint positions.
- **Language:** task instruction.
- **Point / FK conditioning** (computed once per policy query, from the current frame only; no future frames or labels):
  - Head-camera depth from the simulator, lifted to 3D points.
  - A hand/object visibility mask that selects which points are conditioned on. **This mask is rendered from the simulator's ground-truth object meshes and poses** and the robot's URDF forward kinematics (current joint positions). It is privileged simulator information, not an image-based segmentation.
  - Hand keypoints (21 per hand) from URDF forward kinematics of the current joint positions.
- No tactile input, and no action history beyond the model's own context.

## Evaluation protocol
- 26 tasks × 4 channels (None, Equi., Inv., Full) × 50 episodes = 5,200 episodes; 0 errors.
- Official `run_policy.py` seeds: `episode_seed = base_seed + episode_index - 1`, base `1TT00000` for None/Equi./Inv. and `2TT00000` for Full.
- Official step budget and stable-success early stop (dwell 0.5 s); 60 Hz physics, 20 Hz control.
- Sampling: guidance 1.0, 4 denoising steps, 32 action steps executed per query, binomial-5 action smoothing.
- Efficiency: per task, pooled over successful episodes across channels (`sum(expert_time_step) / sum(steps_to_stable_success)`); overall = mean over the 26 tasks (all 26 have successes).

## Results
| SR | LSCR | Eff. | Score |
|---|---|---|---|
| 56.38 | 75.26 | 0.948 | 68.72 |

| Channel | SR | LSCR |
|---|---|---|
| None | 55.46 | 74.81 |
| Equi. | 54.15 | 72.76 |
| Inv. | 59.54 | 77.23 |
| Full | 56.38 | 76.25 |

## Deviations from the reference setup
- Uses head-camera depth and a simulator-rendered visibility mask (ground-truth object poses) as described above.
- Benchmark version: `scenes/`, `success/`, `benchmark/`, and `script/eval_budget.sh` are byte-identical to Bench2Dex commit `24b4873` (2026-10-13). `run_policy.py` adds only policy-side hooks (live Point/FK geometry, async inference, camera selection, remote timeout, episode recording); seeds, step budget, and success logic are unchanged. Later official changes not included: success conditions of tasks 27 (container zone), 32 (tray tolerances), and 80 (mouse threshold); stage order/dependencies of tasks 21, 22, 27, 32, 42, 60, 64; task prompts aligned in `05d3657`. `expert_time_step` (step budget and efficiency reference) is unchanged for all tasks.
- Language: the model receives the task text it was trained with.
