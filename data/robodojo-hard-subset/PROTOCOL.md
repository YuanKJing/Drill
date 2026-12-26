# RoboDojo Hard Subset

The seven tasks each used 32 development rollouts with the Drill workflow. Each task ran in one exploration environment. Manual exploration and program rehearsals shared that budget. The submitted controller was frozen for evaluation, with up to four concurrent workers on held-out layouts.

## Files

| File | Contents |
| --- | --- |
| [summary.csv](summary.csv) | One row per task, with formal scores, success counts, elapsed time and model usage |
| [training.csv](training.csv) | 224 development rollouts, including interactive attempts and rehearsals |
| [formal.csv](formal.csv) | 325 held-out episodes with layout, outcome, partial credit, step count and timing |
| [settings.csv](settings.csv) | Task-specific limits, model, observation settings, concurrency and frozen controller digest |
| [tool_usage.csv](tool_usage.csv) | Tool calls and elapsed seconds from the timing records of rehearsals and formal programs |

Join the episode files on `task` and the one-based rollout or episode number. In the tool table, `phase` chooses the file and `number` selects the row within the task. Empty cells indicate fields the harness did not record for that mode. Per-worker timings overlap. Task elapsed time measures wall time from launch to completion.

## Scoring

The formal score is the sum of episode points divided by the scheduled episode count for that task. A success earns 100 points. Other episodes receive their native partial credit, with missing evidence worth zero. All 325 formal episodes had a recorded native score. The success percentage counts only full successes.

Training outcomes come from the simulator's final summary. `training_native_successes` counts successes in both exploration modes. `rehearsal_successes` counts only the rehearsals. The training outcomes do not enter the formal score.

## Reproduction notes

- The environment used Isaac Sim 5.1, dual-arm ARX X5 control at 25 Hz and RGB-D observations. Each task received a terminal demonstration image. The main model was GPT-6.3 Astra with high reasoning effort. The auxiliary vision model used medium effort.
- The [RAX native backend](https://github.com/robot-agent-exploration/rax/tree/16e75db0d0258a4870935d0c4b2402ab618db11d) was adapted for Drill with [RoboDojo](https://github.com/RoboDojo-Benchmark/RoboDojo/tree/ee67a1468510da7624a089164402359f2afc72c8). The evaluation schedule follows [section 10.3 of the RAX paper](https://arxiv.org/html/2610.22496#S10.SS3).
- The pinned asset revision `91f76c28d93dd20c5fa46ce6a5a1d96a4f384acd` was unavailable. The runs used a cached official snapshot at `269457a3b42d8d0ae69898a601f2c1487c2f826e`. All 1,005 source layout files for these tasks were checked against that snapshot. The episode tables include the SHA-256 digest of each layout file.
- Layout indices are zero-based. Most tasks used collection 0 for development and collection 1 for evaluation. Hang mugs used an ordered pool of collections 0, 1 and 2, labeled 3. Indices 0–49 were held out and development started at 50. Pour by language used the first 50 layouts of collection 2 for evaluation because collection 1 shared three files with development. Within each task, the development and formal layout digests are disjoint.
- Formal programs had no live coding agent. Some frozen programs called the vision service through the harness tool named `gemini_generate`, routed to Astra. Those calls are included in the usage totals. The tool table omits interactive calls without timing records.
- Total tokens include agent input, output and auxiliary tokens. Cached input is a subset of input. API-equivalent USD is an estimate using the dashboard's rates per million uncached input, cached input and output tokens. The rates are $8, $0.40 and $40 up to 272,000 input tokens per request, then $16, $0.80 and $60 above that threshold. These estimates do not represent billed amounts.
