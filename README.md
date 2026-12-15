# Drill 项目主页

论文 *Not Every Trial Deserves a Token: Accelerating Robot Agents with Local Drilling* 的项目主页。纯静态页面，没有构建步骤，也不请求任何外部字体或 CDN。

> 论文在 RSS 2027 双盲评审中，页面上有作者姓名。仓库保持 private，评审结束前不要开 GitHub Pages，也不要把链接放进投稿材料。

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
| `static/js/main.js` | 艺术字重播与循环、视频墙、播放列表、各组标签页（真机 / 机制 / 示例 / 基准，支持 `#ex-drill-lb` 这类锚点直达）、短片循环、步骤条、仿真画廊、图片放大、BibTeX 复制、顶栏与目录的当前节高亮 |
| `static/videos/` | 真机视频（720p、无音轨、已去元数据）；`wall/` 是视频墙的 8× 小片段（384×216） |
| `static/images/` | 论文 Fig. 1–3（WebP）、视频封面（`wall/` 是墙面封面）、`authors/` 作者头像、`drill-logo.svg`（无留白的 Drill 标志） |
| `static/videos/sim/`、`static/images/sim/` | 仿真短片（DexJoCo，无声循环，每段 8–13 秒）和封面：`result-*`（640×480）是提交的程序在评测布局上的一次运行；`mech-*`（960×720）是学习过程中的练习，按原记录的程序版本、布局和物体位置重跑后以 1280 像素渲染，每一步的检查结果与原日志一致。仿真画廊的片段：`<任务>.mp4`（RoboTwin 2.0）、`lb-*`（LIBERO-10）、`rd-*`（RoboDojo）是 1280×720 完整片段，`-loop` 是 640×360 循环预览；`case-*` 和 `practice-*` 是 960×540 加速卡片 |
| `static/fonts/` | 自托管字体（Latin 子集，SIL OFL）：Inter（正文与界面）、Source Serif 4（标题、主张句和大数字） |
| `serve.py` | 本地预览服务器（支持视频拖动） |

## 常见修改

- **作者与单位**：`index.html` 里的 `<p class="authors">`，每位都链到 OpenReview。有头像的用 `static/images/authors/*.jpg`（192×192），没有的用姓名首字母圆形占位（`ava--mono`）。单位还没写。
- **Drill 艺术字**：`index.html` 首屏的内联 SVG，七笔对应七个阶段，白点是 rest state；动画在 `style.css` 的 `wm-*` 关键帧里，第 6 笔会失败一次再从自己的白点重画；空闲时只有白点依次跳动、硬币翻转（`main.js`，用 Web Animations，不改笔画）。颜色是每笔的 `--c`。
- **加视频**：在 `.playlist` 的 `#rail-piper`（Piper 双臂）或 `#rail-hands`（灵巧手）里复制一个 `<button class="clip">`，改 `data-src`、`data-poster`、`data-title`、`data-text` 和时长，并改标签上的数字。
- **视频墙**：首屏下方的 `#wall`，8 列 × 7 行的横向长方形：Drill 标志占正中一行的两格（内联 SVG，与 `static/images/drill-logo.svg` 同形，viewBox 已裁到笔画外沿）。里面两圈留给真机：每个任务只放一段 8× 视频，现在 12 段，上下左右都对称（紧贴标志的一圈 10 格全满，中间一行两端各一格）：7 个 Piper 任务（倒水是完整原片，含第一次滑脱和原地重试）加 5 段灵巧手原片（`wall/dex-*`，不带动画；去掉了规划时静止不动的等待和操作员伸手复位的片段，点开跳到 Dexterous hands 里对应的那段），其余是白底“Real demo”占位；最外一圈 26 格是仿真（16 个 RoboTwin 2.0、10 个 LIBERO-10 任务，2×，`wall/rt-*`、`wall/lb-*`，远景和以机器人动作为中心的特写交替），点开时打开仿真画廊里 `data-src` 相同的完整片段；第二圈 16 个“Real demo”占位里，真机上下两行的 12 格放了 RoboDojo（`wall/rd-*`，点开画廊片段）和 DexJoCo（`wall/dj-*`，点开跳到 Learned in simulation），只留真机两侧 4 格占位。≤1000 px 去掉仿真圈（6×5），≤700 px 再去掉第二圈（4×3），标志始终居中；隐藏的格子不加载。这一块 HTML 由 `~/Movies/video-wall/make_wall8.py` 生成：加真机任务就在脚本的 `SRC` 里加一行（原片、长度、名字、完整视频、格子位置），再跑 `encode` 和 `install`，不要手改；仿真格由 jmy 的 `drill-site-build/fill_wall_sim.py` 填入（不在仓库里）；`make_wall8.py install` 会把页面里已有的 26 个仿真格原样保留，不用再跑一次。`button.wt__cap` 的 `data-open` 指向播放列表里的完整视频。
- **版式（12-15 重排）**：从上到下是首屏、视频墙、`.brief`（一句主张 + 三个数字）、真机（`#demos`，播放器 + 右侧两组标签）、`#how`（机制讲解）、仿真画廊（`#sim`）、正文。每节上下留白都是 `--sec`，正文宽度 `--text`；节标题统一为 `.eyebrow` 小标签 + 衬线 `h2` + 一段说明，白底和浅底交替。同一屏只放一组视频，多的放进标签页。
- **机制讲解（`#how`）**：三个机制标签（Retry in place / Practise from the failed step / Then pass the whole task，颜色同论文：紫、蓝、墨），每个下面是示例小标签（DexJoCo、RoboTwin、LIBERO、真机），一次只显示一个示例的 2–3 段短片。原来的 Learned in simulation 机制块、Local retry 真机三段、Typical runs、Practise from the saved state 都并到这里了（由 `drill-site-build` 的 `build_site_sim.py`、`add_cases.py`、`add_practice.py` 生成的标记块已不存在，重跑这些脚本前要先改成现在的结构）。短片下的步骤条用 `data-track`（`[秒, 第几格, 状态, 文字]`），`main.js` 按 `currentTime` 更新。
- **仿真画廊（`#sim`）**：一个基准一个标签：DexJoCo（3 个任务的提交程序效果）、RoboTwin 2.0（16）、LIBERO（10）、RoboDojo（6）。每格进入视口循环预览，点开在 `#watch` 弹窗里原速播放。视频墙上的仿真格子会打开对应标签或弹窗。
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

