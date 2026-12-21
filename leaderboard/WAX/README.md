# WAX

[Paper](https://arxiv.org/abs/2612.06185) · [Weights](https://huggingface.co/HorizonRobotics/WAX/tree/main/Bench2Dex)

WAX is a world-action model for cross-embodiment robot learning. It uses visual context to predict future motion and combines a shared end-effector representation with robot-specific joint control.

## Bench2Dex evaluation

One checkpoint covers all 26 tasks across 12 robot embodiments. The model uses chest and wrist RGB images, proprioception and language. It uses no tactile observations during training or evaluation.

The adapter uses measured joint positions, robot link poses, camera extrinsics and forward kinematics to express the end-effector state in the chest camera frame. The policy receives no object poses or task progress signals. At 20 Hz, WAX predicts 32 absolute arm and hand joint targets per query and executes up to 20 before replanning. Video and action generation use 10 denoising iterations.

Each of the 26 tasks was evaluated in all four channels with 50 episodes per channel. We used the official task budgets, seeds, randomization, joint limits and stable-success criteria. We ran ten episodes per simulator process and combined the native records with the Bench2Dex summary writer. All scored successes and failures are included. No episodes were retried, skipped or replaced.

| Episodes | Stable successes | SR | LSCR | Eff. | Score |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 5,200 | 3,346 | 64.35% | 81.40% | 1.005009 | 75.63 |
