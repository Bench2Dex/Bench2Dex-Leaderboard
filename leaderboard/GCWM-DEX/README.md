# GCWM-DEX

Termitech X-Lab, TermiTech

GCWM-DEX uses visual, tactile and proprioceptive observations to control a UR5 with a Schunk hand. This partial submission covers Microwave Bowl Loading. Overall metrics are unreported.

Task 44 only. One checkpoint (step 12000), 16-action execution window, four channels of 50 episodes each. An earlier checkpoint was also evaluated. This submission reports one complete run, including both failures. The runner supplied anchor files in all channels, including Full. In each channel 45 of 50 anchor source groups were used in training. This describes source overlap, not identical randomized scenes. The generalization split was seen.

Bench2Dex checkout fd90dcc625b66c2e535a8b25bcf75bc81c7b080d. Reach-and-stop evaluation used a 3,183 physics-step budget and a 0.5 s dwell. Seeds start at 104400000 for None, Equi. and Inv., and 204400000 for Full, increasing by one. Channel logs combine simulator records in episode order with private paths anonymized.

Stable successes were 50, 49, 50 and 49 respectively. Four-channel SR was 99% and LSCR was 99.375%. The other 25 tasks are not reported.
