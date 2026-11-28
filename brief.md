# brief.md — 求职视频「帮你做任何程序」

## 需求（已确认）
- 用途：B站发布的个人接单宣传视频
- 内容必含：卖点"想用AI但不会用，怕花太多token？"及补全文案；服务范围；**微信 17850523307**
- 时长：45–60s → **52.68s**（27 小节 @123BPM）
- 画幅：16:9，1920×1080，30fps
- 口播：无
- BGM：搜集的曲目，卡点剪辑；音效：无（不额外加）
- 风格：GitHub 深色风格，整个视频表现为"GitHub 仓库页面在渲染"

## Reel Read
```yaml
format: 宣传短片（UI 动效 / 动态排版，单页面滚动跳切）
benchmark: GitHub 官方 Universe 开场动画 · 学界面元素逐个落位、commit 流水感；Stripe 文档页演示 · 学滚动跳切的落点节奏。不学其角色、真实 logo、具体文案
structure: 三候选——①长镜头一页到底 ②仓库页四段滚动跳切(hook→痛点→方案→CTA) ③倒计时式。
  选②：四段对应叙事四拍，跳切落拍即卡点，和音乐律动天然对齐
style: 自定义「GitHub Dark UI」——#0d1117 底、#161b22 面板、#30363d 描边、#2ea043 绿 / #58a6ff 蓝 / #a371f7 紫；JetBrains Mono(拉丁) + Noto Sans SC(中文)；所有元素用 GitHub 语法说话：README 打字机、红✗列表、diff 绿行、Merged 紫章、contribution 热力图、终端
signals: ①Merged 紫章拍点砸落(记忆点) ②contribution 热力图扫掠填充 ③README/终端打字机对拍。翻掉的俗套：不用居中大字+淡入、不用紫蓝渐变、不整体同时进场
takeaway: "把活交给他，微信一条就能上线"
hook: 第0秒页面骨架快速落位，仓库名打字机敲出
signature: 第23.4s(bar12) Merged 印章随重拍砸落+屏幕轻震
palette: 见上
type: JetBrains Mono 400/800 + Noto Sans SC 400/700；正文≥30px，标题 48–56px，微信号 84px
motion: 落位=位移+缩放(200–280ms)；打字机对八分音符；元素带2–4px落拍回弹；无相机运动，仅页面滚动跳切
camera: 无(纯 UI)
texture: 细网格噪点无；仅边框 1px、阴影 0 8px 24px rgba(0,0,0,.4)
sound: 用户搜集曲 Liquid Flame (CC0, Of Far Different Nature, OGA)，取 102.776s 起 52.68s，BPM=123
audio-sources: BGM=搜集曲目；音效=关闭；口播=无
narration: 无
forbidden: 不出现 GitHub/Octocat 商标本体；不用 emoji(字体不稳)；不用 Math.random；数字不虚构业绩(热力图配文"每个格子=一次交付"为示意)；不留黑帧；结尾落版定格
```

## 分镜表（bar=1.9512s，beat=0.4878s）
| 镜头 | 区间 | 要解释的变化 | 关键事件(节拍) |
|---|---|---|---|
| S1 repo-hook | 0–1.95 | 页面落位+仓库名 | b0 骨架落位; b1–4 仓库名打字; b2 Public 章弹入 |
| S2 problem | 1.95–13.66 | 痛点列表逐条出现 | b4 README.md 标签; b4–8 标题打字"想用AI，但不会用？"; b8/10/12/14 四条✗痛点; b16–24 终端报错逐行 |
| S3 pr | 13.66–29.27 | 从问题到解决，PR 合并 | b28 PR 头滑入+标题打字; b32 Open 章; b34/36/38/40 diff 绿行; **b48(23.41s) Merged 砸落**; b48–56 热力图扫掠; b58 配文 |
| S4 term | 29.27–42.10 | 交付流程跑通 | b60 终端滑入; b62–78 四行流程打字; b80 All checks passed ✓; b84 ●在线接单 chip |
| S5 cta | 42.10–52.68 | 联系方式落版 | b86 卡片滑入; b88–92 标题打字; **b94(45.85s) 微信号大块弹出**; b100 配文; b104–108 定格落版 |

## 音频
- 源：audio/liquid-flame2.mp3（CC0），取 102.776s → 155.46s
- 节拍网格：B=0.4878s(123BPM)，视频 t=0 对齐源内节拍网格

## 渲染管线（电脑不可用 → GitHub Actions）
- 仓库含本项目全部文件 + render_actions.mjs(Playwright 截帧) + render.yml
- Actions: 装 Chromium+ffmpeg → 逐帧截图 → ffmpeg 合成 → artifact + commit 到 render-out 分支
- 需要用户提供一次 GITHUB_TOKEN（建仓库/推代码/取产物）

## 确认记录
- 2026-11-28 用户选定：45–60s / 无口播 / 搜集曲子卡点 / 不要(合成)声音 / 卖点文案由 AI 补全 / GitHub 风格+GitHub 渲染 / 渲染放 GitHub Actions（电脑暂不可用）
