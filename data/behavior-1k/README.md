# Drill on BEHAVIOR-1K

**Formal Q-score 90.56 / 100** · **52/60 episodes completed**

We evaluated six tasks with the RAX BEHAVIOR backend and a simulated Galaxea R1 Pro. Each task used 32 development rollouts and ten held-out test instances (301–310). The table reports only test results.

| Task | Evaluation mode | Completed | Completion rate | Mean Q-score (0–100) |
| --- | --- | ---: | ---: | ---: |
| Boxing books up for storage | Frozen program | 4/10 | 40% | 63.33 |
| Getting organized for work | Agent in the loop | 8/10 | 80% | 80.00 |
| Sorting household items | Agent in the loop | 10/10 | 100% | 100.00 |
| Clearing food from the table into the fridge | Agent in the loop | 10/10 | 100% | 100.00 |
| Cleaning up the desk | Agent in the loop | 10/10 | 100% | 100.00 |
| Loading the car | Agent in the loop | 10/10 | 100% | 100.00 |
| **All tasks** | | **52/60** | **86.67%** | **90.56** |

## Scoring and run history

The reported Q-score is the mean of six task Q-scores, weighted equally. Each task score averages all ten native simulator scores, including zeros. We calculate the averages before rounding. Completion requires the entire task. Q-score also credits partial progress. Training scores are excluded from all test metrics.

- **Desk cleanup.** The first evaluation could not load its parent conversation and ran zero control steps on every instance. We restored the missing training history and repeated all ten instances using the same frozen program, handoff, memory and compacted conversation. The table uses this repeat only.
- **Getting organized for work.** Seven settled outcomes were retained. The interrupted or unstarted layouts 304, 309 and 310 were run from the original checkpoint to finish the schedule.
- **Recording errors.** The simulator and controller confirmed completion on the following runs despite storage errors while recording traces or exports. The raw harness outcomes remain in the CSV. Getting organized for work (308), Clearing food from the table into the fridge (309, 310).

## Downloads

- [Formal test results](formal.csv) — 60 scored episodes, with completion flags, control steps, Q-scores, agent token counts and trace status.
- [Training records](training.csv) — 192 charged rollouts. Rollout IDs may skip refunded attempts. Rehearsals count toward the same budget. Desk training rollout 5 has no valid native Q-score, so its field is blank. The training mean uses the available scores.
- [Task summaries and resource use](summary.csv) — test and training metrics in separate columns, elapsed time, recorded token usage and API-equivalent cost estimates in USD.

## Run records

Use `task` and `instance` to join formal files. Use `task` and `rollout` to join training files. Each test instance has exactly one scored run.

- [Formal run log](formal_runs.csv) covers all 60 scored episodes. It records the evaluation seed, control steps, wall time, agent requests, retries and token counts. The timing columns cover selected phases of the run. Blank fields indicate unavailable or inapplicable values.
- [Training run log](training_runs.csv) covers all 192 charged rollouts, including their environment slots, step limits and end flags. In both logs, `control_dt` is the time per control step in simulated seconds.
- [Tool usage](tool_usage.csv) lists calls and elapsed seconds by test episode and tool. The harness labels its external analysis interface `gemini_generate` even when another model handles the request. The `protocol_or_rejected` category includes protocol traffic.
- [Excluded attempts](excluded_attempts.csv) records three refunded training calls, ten failed desk launches, the interrupted work episode and the work launch that failed before starting. None of these attempts enters the formal scores.
- [Experiment settings](settings.csv) lists the observation profile, worker counts, seed settings and reasoning effort. The main agent used GPT-6.3 Astra with high reasoning effort. Reviews and auxiliary vision calls used medium effort.

[View the animated task comparison](https://yuankjing.github.io/Drill-project-page/#behavior-1k)

Resource totals follow the experiment monitor. Input includes cached tokens. Test agent usage is a subset of agent usage. Reviews and vision calls are counted separately in the total. A blank usage field means unavailable. The usage_incomplete flag identifies missing usage, including an auxiliary call on the work-organization task. Costs are estimates. Elapsed times include pauses and can overlap across tasks.

This release contains numerical results and experiment metadata only. Simulator assets, demonstrations, private conversations, raw traces and credentials are excluded.
