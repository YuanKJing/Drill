# Drill 项目主页

论文 *Not Every Trial Deserves a Token: Accelerating Robot Agents with Local Drilling* 的项目主页。纯静态页面，没有构建步骤，也不请求任何外部字体或 CDN。

> 论文在 RSS 2027 双盲评审中，页面上有作者姓名。仓库保持 private，评审结束前不要开 GitHub Pages，也不要把链接放进投稿材料。

## 本地预览

```bash
python3 -m http.server 4317 --directory .
```

然后打开 http://localhost:4317 。

## 目录

| 路径 | 内容 |
|---|---|
| `index.html` | 全部页面内容 |
| `static/css/style.css` | 样式 |
| `static/js/main.js` | 首屏小图表、播放列表、两路视频同步、图片放大、BibTeX 复制 |
| `static/videos/` | 真机视频（720p、无音轨、已去元数据） |
| `static/images/` | 论文 Fig. 1–3（WebP）和视频封面 |
| `static/drill-paper.pdf` | 投稿版 PDF（匿名） |

## 常见修改

- **作者与单位**：`index.html` 里的 `<p class="authors">`。单位还没写，确认后加在姓名后面。
- **加视频**：在 `.playlist` 里复制一个 `<button class="clip">`，改 `data-src`、`data-poster`、`data-title`、`data-text` 和时长。
- **rollout / 测试摆放对比**：`#generalisation` 一节，两个视频是 `#pair-a` 和 `#pair-b`，柱子示意图是内联 SVG。
- **首屏小图表的数据**：`static/js/main.js` 顶部的 `RETRY`，数值来自论文 Fig. 3a。
- **表格数字**：直接改 `index.html` 里的两张表，数值来自论文 Table I、Table II。

## 视频处理

```bash
ffmpeg -i in.mp4 -an -map_metadata -1 -map_chapters -1 -vf "fps=30,scale=1280:720:flags=lanczos" -c:v libx264 -preset slow -crf 27 -pix_fmt yuv420p -movflags +faststart static/videos/name.mp4
```
