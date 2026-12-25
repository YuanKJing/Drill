# Drill on BEHAVIOR-1K

This release covers two completed tasks from a six-task experiment. Each task used 32 development rollouts, followed by one evaluation on each of the ten held-out instances 301–310. We used the RAX BEHAVIOR backend and the Galaxea R1 Pro in simulation. The two tasks used different evaluation modes.

| Task | Test mode | Completed | Completion rate | Mean Q-score (0–100) |
| --- | --- | ---: | ---: | ---: |
| Boxing books up for storage | Frozen program | 4/10 | 40% | 63.33 |
| Clearing food from the table into the fridge | Agent in the loop | 10/10 | 100% | 100.00 |

**How to read the results.** Completion requires the whole task. Q-score gives partial credit for goals the simulator marks as satisfied. For example, the books controller packed five of six books on instance 301, earning 83.33 points without completing the task. Mean Q-score is the arithmetic mean across all ten instances, including zeros.

**Recording errors on fridge instances 309 and 310.** Both simulator reports marked the task complete with a valid native success and Q-score of 100. The controller also reported completion. The evaluation harness recorded two errors when it ran out of disk space writing traces, so it recorded eight successes and two errors. All ten episodes count toward task completion and Q-score. The per-episode file retains both the completion flag and the original harness outcome. Neither episode was rerun.

## Files

- [Formal results](formal.csv) contains one row per test instance, including completion, Q-score, control steps, agent token usage, harness outcome and trace-write status.
- [Training rollouts](training.csv) contains all 64 development runs on instances 0–31. Interactive rollouts and full-program rehearsals share the 32-rollout budget for each task.
- [Summary and resource use](summary.csv) includes training and test results, elapsed time, token counts and estimated API-equivalent cost in USD for each task.

The token total includes agent input, agent output, reviews and vision calls. Cached tokens are included in input. Test agent tokens are a subset of agent usage. The frozen program made no agent calls during testing. Cost estimates use the experiment monitor’s reference rates and do not represent an invoice. Elapsed time covers development and evaluation for that task. Tasks ran concurrently.

Only numerical results and run metadata are included. Simulator assets, demonstrations, raw traces and credentials are excluded.
