# Drill 项目主页

论文 *Not Every Trial Deserves a Token: Accelerating Robot Agents with Local Drilling* 的项目主页。纯静态页面，没有构建步骤，也不请求任何外部字体或 CDN。

线上地址：https://yuankjing.github.io/Drill/ 。由 GitHub Pages 从 `main` 分支根目录发布，推送到 `main` 后约 1 分钟自动更新。页面带 `noindex`，搜索引擎不收录；要收录就删掉 `index.html` 里的 `<meta name="robots">`。

## 本地预览

```bash
python3 serve.py
```

然后打开 http://localhost:4317 。要用这个脚本而不是 `python3 -m http.server`：后者不支持 Range 请求，视频进度条拖不动。

## 目录

| 路径 | 内容 |
|---|---|
| `index.html` | 全部页面内容 |
| `static/css/style.css` | 样式 |
| `static/js/main.js` | 艺术字重播与循环、视频墙、播放列表、Local retry 与仿真短片循环、步骤条、仿真画廊、图片放大、BibTeX 复制、顶栏与 On this page 的当前节标记 |
| `static/fonts/` | 正文用的四套可变字体（EB Garamond、Inter、Inter Tight、JetBrains Mono），只取拉丁字符子集（woff2，共约 170 KB），来自 Google Fonts，SIL OFL 1.1，许可证在同目录 `OFL-*.txt` |
| `static/videos/` | 真机视频（720p、无音轨、已去元数据）；`wall/` 是视频墙的 8× 小片段（384×216） |
| `static/images/` | 论文 Fig. 1–3（WebP）、视频封面（`wall/` 是墙面封面）、`authors/` 作者头像、`drill-logo.svg`（无留白的 Drill 标志） |
| `static/videos/sim/`、`static/images/sim/` | 仿真短片（DexJoCo，无声循环，每段 8–13 秒）和封面：`result-*`（640×480）是提交的程序在评测布局上的一次运行；`mech-*`（960×720）是学习过程中的练习，按原记录的程序版本、布局和物体位置重跑后以 1280 像素渲染，每一步的检查结果与原日志一致。仿真画廊的片段：`<任务>.mp4`（RoboTwin 2.0）、`lb-*`（LIBERO-10）、`rd-*`（RoboDojo）是 1280×720 完整片段，`-loop` 是 640×360 循环预览；`case-*` 和 `practice-*` 是 960×540 加速卡片 |
| `serve.py` | 本地预览服务器（支持视频拖动） |

## 常见修改

- **排版（2026-12-18 改版，参照 XSteer 项目页）**：首屏（Drill 艺术字、标题、作者、单位）和视频墙保持原来的 Helvetica 字体和位置，配色变量（`--check`、`--drill`、`--retry`、`--coin`、`--grad` 等）没动。其余部分：节标题用 EB Garamond，正文 Inter，卡片小标题和大数字 Inter Tight，小标签和代码 JetBrains Mono（`style.css` 顶部的 `@font-face`，变量 `--sans`、`--tight`、`--serif`、`--mono`；`--font` 只留给首屏和视频墙）。每一块是一条通栏（`.theater`），之间是整宽细线；真机一条通栏一个总标题 Real-robot demos，下面按机器人分三个副标题（`.robot`，小一号的衬线字）：Dual-arm Piper（`#dual-arm-piper`，播放器和播放列表，倍速按钮在这一行右边、只管这个播放器）、Dexterous hands、Astribot，三部分之间是正文宽的细线；Local retry 另起一条；一部分的第一块在标题上方有小号等宽标签（`.eyebrow`：Real world、Simulation、Paper）。顶栏 `#bar` 在首屏是透明的一行，页面一滚动就变成悬浮的圆角条，当前所在一节加下划线。12-18 第二轮参照 Pixel Code Policy 收紧了留白：各节上下内边距 `clamp(40px, 4.4vw, 64px)`（原来最大 104 px），正文各节之间最大 64 px，节标题最大 46 px（正文里 38 px），标题下的引导段落限 48em 宽。动效只跟着操作走、不自己动：点标签或播放列表时，变化的内容从所点标签那一侧滑入（`main.js` 的 `enter()`，`@keyframes tin`）；Experiments 里 “Recovery off and on” 表第一次出现在屏幕上时，每行的线从 off 点逐行长到 on 点（`.recov.is-in`）；可点的卡片悬停时上浮 1 px。系统设置了减少动态效果时全部关闭。`On this page`（`.toc`）列出全页各节，三个机器人缩在 Real-robot demos 下面（`.toc__sub`，从左边的竖线伸出短横）：≥1500 px 固定在左侧页边、视频墙滚出去后才出现；1001–1499 px 在正文左边一栏；≤1000 px 是正文上方可折叠的框，默认收起。
- **作者与单位**：`index.html` 里的 `<p class="authors">`，链到个人主页或 Google Scholar，没查到的三位（Yuyang Wang、Yuxiang Xie、Liangliang）链到 OpenReview。有头像的用 `static/images/authors/*.jpg`（192×192），没有的用姓名首字母圆形占位（`ava--mono`）。单位在下面的 `.affils`，两行：COCOMatrix、Caltech、Tsinghua / CUHK-Shenzhen、SJTU、Fudan、Brown，作者名后的上标就是这里的编号（12-18 去掉了哈工大，之后的编号顺延减一）；校徽在 `static/images/affil/`。
- **Drill 艺术字**：`index.html` 首屏的内联 SVG，七笔对应七个阶段，白点是 rest state；动画在 `style.css` 的 `wm-*` 关键帧里，第 6 笔会失败一次再从自己的白点重画；空闲时只有白点依次跳动、硬币翻转（`main.js`，用 Web Animations，不改笔画）。颜色是每笔的 `--c`。
- **加视频**：在 `.playlist` 里复制一个 `<button class="clip">`，改 `data-src`、`data-poster`、`data-title`、`data-text` 和时长。
- **视频墙**：首屏下方的 `#wall`，8 列 × 7 行的横向长方形：Drill 标志占正中一行的两格（内联 SVG，与 `static/images/drill-logo.svg` 同形，viewBox 已裁到笔画外沿）。里面两圈留给真机：每个任务只放一段 8× 视频，现在 12 段，上下左右都对称（紧贴标志的一圈 10 格全满，中间一行两端各一格）：7 个 Piper 任务（倒水是完整原片，含第一次滑脱和原地重试）加 5 段灵巧手原片（`wall/dex-*`，不带动画；去掉了规划时静止不动的等待和操作员伸手复位的片段，点开跳到 Dexterous hands 里对应的那段），其余是白底“Real demo”占位；最外一圈 26 格是仿真（16 个 RoboTwin 2.0、10 个 LIBERO-10 任务，2×，`wall/rt-*`、`wall/lb-*`，远景和以机器人动作为中心的特写交替），点开时打开仿真画廊里 `data-src` 相同的完整片段；第二圈 16 个“Real demo”占位里，真机上下两行的 12 格放了 RoboDojo（`wall/rd-*`，点开画廊片段）和 DexJoCo（`wall/dj-*`，点开跳到 Learned in simulation），只留真机两侧 4 格占位。≤1000 px 去掉仿真圈（6×5），≤700 px 再去掉第二圈（4×3），标志始终居中；隐藏的格子不加载。这一块 HTML 由 `~/Movies/video-wall/make_wall8.py` 生成：加真机任务就在脚本的 `SRC` 里加一行（原片、长度、名字、完整视频、格子位置），再跑 `encode` 和 `install`，不要手改；仿真格由 jmy 的 `drill-site-build/fill_wall_sim.py` 填入（不在仓库里）；`make_wall8.py install` 会把页面里已有的 26 个仿真格原样保留，不用再跑一次。`button.wt__cap` 的 `data-open` 指向播放列表里的完整视频。
- **仿真一节（Learned in simulation）**：`index.html` 里 `<!-- sim-demos:begin -->` 到 `<!-- sim-demos:end -->`。上排三张卡是三个任务的效果（汉诺塔 7 步、搭 6 块积木、热饭装篮），不放分数和用时。下面是一整块机制演示（`.mech`，12-11 手工重排并改写文案）：一个总标题 “Each failure is fixed where it happens”、一段说明和图例，然后三行排在一起，每行左边是这一行要说的意思（`.mech__say`：Retry in place / Practise from the failed step / Then pass the whole task），右边两段短片。≥760 px 都是“文字在左、两段短片在右”（≥1000 px 三列等宽，和上排三张卡对齐）；560–760 px 文字在上、两段短片仍并排；<560 px 单列。每段短片下面有一条步骤条（`.steps`），随视频时间变化：`data-track` 是 `[秒, 第几格, 状态, 文字]` 的列表，由该次运行的事件日志算出，`main.js` 里 “Simulation clips” 一段按 `currentTime` 更新；步骤条下的文字留两行高。每个任务只有一个 session。短片进入视口才循环播放（`main.js` 的 `retryClips`）。样式在 `style.css` 的 “Learned in simulation” 一段。注意：这一节最初由 ywang 的 `build_site_sim.py` 生成（脚本不在仓库里），再用那个脚本重新生成会冲掉 `.mech` 这块的排版和文案，需要先把脚本同步成现在的结构。
- **Astribot**：`#astribot`，Real-robot demos 下的第三个副标题，在 Dexterous hands 下面，同样式（`.dex`），只有一段时 `.dex__grid--one` 让它占三分之二宽并居中。现在是星尘 S1 叠碗（Drill 会话 stack-bowls-drill-010 的试跑，4×，左下角 Drill 代码面板、左上角代理原话），制作文件在 `~/Movies/astribot-stack-bowls-demo/edit`（`anim_a2.py`，见 `project.md`）。不进播放列表和视频墙。
- **Local retry**：`#local-retry`，只放真机一次运行的三段（失败、原地重试、成功，4×），三列占满正文宽，说明文字在视频上方；仿真放在下面的画廊。
- **仿真画廊（Simulation gallery）**：`#sim` 一节，RoboTwin 2.0（16 个任务）、LIBERO（10）、RoboDojo（6）三组 `.simbench`。每格进入视口循环预览，点开在 `#watch` 对话框里看完整片段；都是冻结的提交程序在评测布局上重放（不调用模型）。后面两块带步骤条：`<!-- sim-cases -->` 的 Typical runs（4 张卡）和 `<!-- sim-practice -->` 的 Practise from the saved state（两次学习过程，各一对同样机器人时间的片段：从头整次运行 vs 从第 1 阶段后的保存状态只练失败的一步；LIBERO living6，RoboTwin hanging_mug 由系统自动触发练习）。这几块分别由 jmy 的 `drill-site-build/add_libero.py`、`add_cases.py`、`add_practice.py` 写入（不在仓库里），改文案先改脚本再重跑。
- **参考文献**：正文最后的 `#references`（照 Fast-RUA：圆点列表，每条只放题目、链到 arXiv），顺序和题目按论文 PDF 的 References 一节，链接都对过 arXiv 上的题目。论文参考文献有增减时同步改这里和目录栏。
- **表格数字**：直接改 `index.html` 里的表。In-rollout recovery 表的 RoboTwin 行是 16 个任务全部 33 个冻结程序的 off/on 配对（CocoHeuristic `prereg/2026-12-14_jmy_recovery_offon_all.md` 的展示规则：先合并行，再列出至少 3 个布局结果不同的任务（按胜减负排序），其余合并一行；数据 jd-h200 `/mnt/workspace/jmy/tmp/s1_supp_20261204/recovery_all_1215.json`，脚本 `rec_table.py`），Hanoi7 行、By benchmark 表的 DexJoCo 两行和 Frozen Drill programs 表的 DexJoCo 行来自论文 Table I、Table II；By benchmark 表的 LIBERO、RoboTwin、RoboDojo 行按 CocoHeuristic `results/ALL_RUNS.csv`（jmy 的 final runs，两种方法都跑过的任务，任务均值再平均）和预算账本（每个 run 的 token、首末次模型调用的时间）在 2026-12-14 重算。

## 视频处理

```bash
ffmpeg -i in.mp4 -an -map_metadata -1 -map_chapters -1 -vf "fps=30,scale=1280:720:flags=lanczos" -c:v libx264 -preset slow -crf 27 -pix_fmt yuv420p -movflags +faststart static/videos/name.mp4
```

首个汉诺塔视频的 4× 按钮使用预先加速的 60 fps 文件，浏览器以 1× 播放。这样可以保持连续播放，切换倍速时按原片时间换算位置。更新原片后，用下面的命令重新生成它。

```bash
ffmpeg -i static/videos/hanoi-rollout-layout.mp4 -an -map_metadata -1 -map_chapters -1 -vf "setpts=(PTS-STARTPTS)/4,fps=60" -c:v libx264 -preset medium -crf 23 -pix_fmt yuv420p -g 120 -movflags +faststart static/videos/hanoi-rollout-layout-4x.mp4
```

带面板的视频是先在原片上叠好面板再压到这里的：汉诺塔两段的制作文件在 `~/Movies/hanoi3-tower-2arm-demo/edit`，叠毛巾那段（`towel-fold-live-drill.mp4`，Drill 会话 towel-fold-drill-008 的实时录像）在 `~/Movies/towel-fold-demo/edit`，擦黑板那段（`whiteboard-erase-live-drill.mp4`，whiteboard-erase-drill-002 的 L2）在 `~/Movies/whiteboard-erase-demo/edit`，方法见各自的 `project.md`。

## 自动同步

Mac 上有一个 launchd 任务 `com.junqi.drill-autopull`，每 2 分钟检查一次 `origin/main`，有新提交就快进拉到这里（脚本 `~/.local/bin/drill-autopull.sh`，日志 `~/Library/Logs/drill-autopull.log`）。本地有没提交的修改或没推送的提交时它只记一条日志、不动文件，要手动合并。`serve.py` 预览时页面每 4 秒查一次当前提交，变了就自动刷新。

```bash
launchctl bootout gui/$(id -u)/com.junqi.drill-autopull    # 停用
launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/com.junqi.drill-autopull.plist    # 启用
```

预览服务器也常驻：launchd 任务 `com.junqi.drill-serve` 开机即起，进程退出会被自动拉起，随时可开 http://localhost:4317（只监听本机，日志 `~/Library/Logs/drill-serve.log`）。自动拉取带来的 `serve.py` 改动会顺手重启它；在本地改 `serve.py` 要自己重启，改页面文件不用。Claude 的预览配置 "drill" 直接连这个端口，不再自己起服务。

```bash
launchctl kickstart -k gui/$(id -u)/com.junqi.drill-serve    # 重启
launchctl bootout gui/$(id -u)/com.junqi.drill-serve    # 停用
launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/com.junqi.drill-serve.plist    # 启用
```

