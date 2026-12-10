# GrimoDex

GrimoDex is Sharpa's agent entry on Bench2Dex. Coding agents explored the simulator on development seeds and wrote
one robot program per task. Each program was frozen before its evaluation and plays with no agent, no learned policy
and no language-model call in the loop; object perception uses a pretrained SAM 3 segmenter. No weights were trained.

Evaluation: Bench2Dex 322c437, 26 tasks x 4 channels x 50 episodes with the formal seeds, each episode played to
stable success or its whole step budget. The inputs and how the evaluation was run are listed in `model.inputs` and
`evaluation.protocol.protocolChanges` of `leaderboard_grimodex.json`.
