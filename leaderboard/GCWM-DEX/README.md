# GCWM-DEX

Termitech X-Lab, TermiTech

GCWM-DEX uses visual, tactile and proprioceptive observations to control a UR5 with a Schunk hand. This partial submission covers Microwave Bowl Loading. Overall metrics are unreported.

Task 44 only. One checkpoint (step 12000), 16-action execution window, four channels of 50 episodes each. We also evaluated another checkpoint. This submission reports one complete run, including both failures. The runner supplied anchor files in all channels, including Full. In each channel 45 of 50 anchor source groups were used in training. This describes source overlap, not identical randomized scenes. The generalization split was seen.

Bench2Dex checkout fd90dcc625b66c2e535a8b25bcf75bc81c7b080d. Reach-and-stop evaluation used a 3,183 physics-step budget and a 0.5 s dwell. Seeds start at 104400000 for None, Equi. and Inv., and 204400000 for Full, increasing by one. Channel logs combine simulator records in episode order with private paths anonymized.

Stable successes were 50, 49, 50 and 49 respectively. Four-channel SR was 99% and LSCR was 99.375%. The other 25 tasks are not reported.

## Control and inference frequency

The simulator runs at 60 Hz and queries the policy interface every three physics steps (20 Hz). Each query returns one action. The policy requests model inference on the first control step of each episode and every 16 control steps thereafter, serving the intervening actions from the current chunk. This gives one inference every 0.8 seconds of simulated time (1.25 Hz during continuous execution). These frequencies describe simulated time. We did not measure wall-clock inference throughput here.

`policy_query_count` counts control-interface calls. For each episode, the model request count equals `ceil(policy_query_count / 16)` because the last chunk may end early. We checked this against the runner's request counters for all 200 episodes. The 142,079 control queries correspond to 8,980 model requests. For example, 729 control queries require 46 model requests.

## Checkpoint selection

Earlier official evaluation results informed our final selection. We had a prior Task 44 result of 193/200. In a paired development comparison, steps 12,000 and 15,000 both achieved 78/80. At step 12,000, development tests of 16-, 12- and 8-action windows yielded 19/20, 18/20 and 19/20, respectively. These tests did not establish a unique winner.

We then ran the full 200-episode Task 44 protocol with step 12,000 and a 16-action window. We chose to report this run after comparing its 198/200 result with the prior 193/200. The reported result is therefore subject to selection on benchmark performance. All four channels come from that single run, with no episode substitutions or pooling across checkpoints.

[Evaluation logs and discussion on Hugging Face](https://huggingface.co/datasets/Bench2Dex/Leaderboard/discussions/23)
