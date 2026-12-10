# Yida 手记

## 本机预览

需要 Node.js 22.22 或以上版本及 Python 3.11 或以上版本。在项目的 website 目录运行以下命令。

~~~sh
pnpm install
pnpm dev
~~~

打开[学习首页](http://127.0.0.1:4321/)可以直接阅读最新文章。「我的知识库」按分类展示站内文章，也收录自己的手记。⌘K 或 Ctrl+K 可搜索站内文章的正文、示例、手记和随记。

三篇示例短文用来体验分节阅读。读到哪一节，下一次就从哪一节继续。选中原句或点击「随手记一句」，保存后可以把随记整理成手记，从出处跳回原段。「订阅」目录可展开网站快捷链接，点「添加订阅」可保存新的学习网站。示例的阅读进度和已保存的文字仅供当前浏览器和端口使用，清除站点数据会清空这些记录。

从「我的知识库」底部可打开[完整 Markdown 知识库](http://127.0.0.1:4321/learn/)。原有[公开站样式预览](http://127.0.0.1:4321/journal/)单独保留。再次启动时可指定端口，例如 pnpm dev --port 4322。

学习区切回浏览器标签时读取最新 Markdown。「继续读」保存在这个浏览器。「完成本卡」以北京时间写入卡片的 reviewed 日期，并同步刷新项目首页索引。读文章和展开答案不会记录复习日期。

## 每日 X 热点

[每日 X 热点](http://127.0.0.1:4321/#feed/daily)按北京时间的期号显示聊天推送原文，默认打开最新一期，日期菜单可回看。定时任务将同一份 Markdown 从标准输入交给项目根目录的 `python3 -B scripts/website.py save-digest YYYY-MM-DD`，写入 `briefs/x/YYYY-MM-DD.md`。同一期订正会原位更新，保存时无需打开网页。运行中的本机页面会在切回或一分钟内读取更新。

## 维护内容和发布

- 在 cards 目录维护 Markdown。按项目约定运行 python3 scripts/refresh.py 刷新索引。
- publication.json 中的 preview 是本机预览的样本。collections 定义专题的封面和阅读顺序，篇目之间的理由取自卡片的「接着读」。
- 上线前，把确认公开的卡片文件名去掉 .md 后填进 released。一个专题的所有篇目都在名单内时，它才出现在公开站。
- 在 website 目录运行 `pnpm check` 和 `pnpm build` 检查公开版本。公开构建从 `released` 生成文章与搜索索引，从 `briefs/x/` 生成各期简报。
- 推送到 GitHub 的 main 后，Pages 工作流安装锁定依赖、检查类型、构建并部署。工作流将成品同步到 gh-pages 分支，再由 Pages 发布。仓库 Settings → Pages 的发布源使用 gh-pages 的根目录。构建会使用 Pages 当前配置的域名与路径。

[线上学习首页](https://sma-yida.github.io/yidalearning/)沿用本机布局。公开站的复习记录、随记和订阅保存在访客自己的浏览器。本机学习区仍能将复习日期写回 Markdown。代码仓库公开，提交到仓库的文件均可被访客读取。

## 阿里云 ESA Pages

在 ESA 导入本仓库，生产分支选 `esa-site`，根目录使用仓库根目录。构建命令使用 `npm run build`，静态资源目录使用 `./public`，安装命令与函数入口留空。该分支根目录的 `package.json` 只使用 Node 内置模块检查预构建的网页和数据文件，日志末尾应显示 `Static site ready in ./public`。

日常修改提交到 `main`。`Prepare ESA Pages site` 工作流使用 Node 24 和 Python 3.11 构建根路径版本，更新 `esa-site` 后由 ESA 部署。部署配置的源文件位于 `website/deploy/esa.jsonc`。

## 专题封面

首个专题的封面由内置 ImageGen 生成，转换为 [WebP](public/images/frontier-research.webp) 后供网站使用。

> Use case: photorealistic-natural. Make one wide landscape editorial feature photograph for Yida Notes, a Chinese independent technical journal. A real high-end AI compute hall seen in exact one-point perspective: long parallel dark teal server racks, worn graphite metal texture, a central aisle with subtle reflected green light, a small number of realistic dim amber status lights along the racks. Refined magazine photography, cinematic but believable, no HDR, low-key muted ink-green palette from near black to desaturated deep forest teal, fine photographic grain, sharply composed with a center vanishing point and a luminous thin cyan-green line in the upper third. Keep it dark but legible and focused. Image will be cropped to 16:9, make important composition stay in the middle 75 percent of height. No people, no text or typography, no logos, no graphic overlays, no watermark, no orange wash, no fantasy elements.

## 模型图鉴

首页的常用参考卡片和侧栏「模型图鉴」都指向 `/models/`。默认看公司与模型关系，可以切换模型目录、独立评测与使用场景；点击型号打开档案，最多选择三个型号并排对比。搜索支持公司中文名、英文名、产品与模型别名，视图、公司、场景和搜索词会保存在网址参数中。

统一维护 `src/data/model-atlas.json`，不在组件里填模型事实或分数：

- `companies`：公司、品牌、产品入口和记忆提示；使用稳定 ID。
- `models`：准确型号、官方定位、编辑建议、限制、开放范围、权重状态和来源；发布时间与核对日期分别记录。`open` 只用于已证实权重可用的型号；计划开放用 `planned`。
- `evaluations`：同一型号、同一指标保留一个明确配置的快照。`aa` 是 AA 综合智能指数，`arena` 是 Agent Arena Index；两种分数分别排序。AA 的 `cost` / `minutes` 是该评测的任务成本与时间，不能当成 token 单价或聊天延迟。未收录数值留空。
- `sources`：官方资料或评测机构的原始页面，保留各自核对日期。
- `glossary`：把混淆名称连接到公司与具体模型；`scenarios` 是基于资料的编辑选用建议。
- `changes`：有事件日期与来源的近期变化；`updateLog`：每次核对的更新记录，保留最近 12 次。首期没有历史涨跌基线，不生成虚构变化。

每周一北京时间 09:00 的本机 Codex 定时任务核对数据。公开网页本身不执行抓取；任务更新数据并检查后推送 main，通过现有部署工作流同步。若部分来源不可用，保留该条目的旧核对日期，说明未完成核对的范围，不仅刷新日期伪装更新。页面超过一周未更新会显示时效提示。

更新完成运行 `pnpm check`（包含关联 ID、来源、日期、评测配置校验）与 `pnpm build`。本机预览需要重新运行 `pnpm dev` 生成 `.preview`。图鉴为静态数据与按需加载的 React 页面，不需要数据库或单独的后端服务。
