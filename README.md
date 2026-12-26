# Drill: Not Every Trial Deserves a Token

Project page for *Not Every Trial Deserves a Token: Accelerating Robot Agents with Local Drilling*.

**[yuankjing.github.io/Drill-project-page](https://yuankjing.github.io/Drill-project-page/)** · Paper and code coming soon

[![Drill: title card of the overview film](static/images/drill-film-poster.jpg)](https://yuankjing.github.io/Drill-project-page/)

Coding agents can learn robot programs by trial and error, but on long tasks every trial replays the whole episode and every failure costs a model call. Drill fixes each failure at the smallest scope that can fix it: it retests one stage from a saved rest state, and retries a missed grasp in place without calling the model.

The page shows:

- **Real robots:** dual-arm Piper, Sharpa dexterous hands and Astribot S1
- **Simulation:** DexJoCo, RoboTwin 2.0, LIBERO-10 and [BEHAVIOR-1K](https://yuankjing.github.io/Drill-project-page/#behavior-1k)
- **Results:** benchmark tables, the method and the experiments

## BEHAVIOR-1K results

[Task summaries and per-episode data](data/behavior-1k/) cover all six tasks, with 192 development rollouts, 60 held-out test episodes and resource use.

## Run it locally

The page is static HTML, CSS and JavaScript, with no build step.

```bash
python3 serve.py
```

Then open http://localhost:4317. Use this script rather than `python3 -m http.server`, which does not support range requests, so the videos cannot be scrubbed.

## Citation

```bibtex
@misc{jing2026drill,
  title  = {Not Every Trial Deserves a Token: Accelerating Robot Agents with Local Drilling},
  author = {Jing, Junqi and Wang, Yuyang and Jia, Mingyuan and Xie, Yuxiang and Chen, Ruoqu and {Liangliang} and Sheng, Pingyue and Fang, Jiaxin and Cong, Xiaoyan and Wan, Weikang and Xu, Mengdi and Gao, Yuxiang},
  year   = {2026}
}
```

## Credits

- Music in the overview film: "Neon Laser Horizon" by Kevin MacLeod ([incompetech.com](https://incompetech.com)), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- Fonts: EB Garamond, Inter, Inter Tight and JetBrains Mono, under the SIL Open Font License 1.1 (license texts in `static/fonts/`).
