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

## AI 热点

[学习首页](http://127.0.0.1:4321/#home)列全本期精选。头条和至多三条重点配摘要，其余用两栏标题。点任一标题可读完整中文解读、判断、后续看点和来源。周一至周六上午 9 点在本机生成精选，周日发布[周报和本周各期](http://127.0.0.1:4321/#feed/daily)。本机页面切回前台或一分钟内刷新。周报和月度回顾先展示综合分析与预测。收藏保存在当前浏览器，月度回顾按本机收藏补充进展。

简报的格式、订正和按周发布方法见[编辑与发布约定](../briefs/README.md)。旧的日期入口和 Markdown 原文继续可读。

## 维护内容和发布

- 在 cards 目录维护 Markdown。按项目约定运行 python3 scripts/refresh.py 刷新索引。
- publication.json 中的 preview 是本机预览的样本。collections 定义专题的封面和阅读顺序，篇目之间的理由取自卡片的「接着读」。
- 上线前，把确认公开的卡片文件名去掉 .md 后填进 released。一个专题的所有篇目都在名单内时，它才出现在公开站。
- 在 website 目录运行 `pnpm check` 和 `pnpm build` 检查公开版本。公开构建从 `released` 生成文章与搜索索引，从 `briefs/weeks/` 和已发布的历史 Markdown 生成简报。
- 推送到 GitHub 的 main 后，Pages 工作流安装锁定依赖、检查类型、构建并部署。工作流将成品同步到 gh-pages 分支，再由 Pages 发布。仓库 Settings → Pages 的发布源使用 gh-pages 的根目录。构建会使用 Pages 当前配置的域名与路径。

[线上学习首页](https://sma-yida.github.io/yidalearning/)沿用本机布局。公开站的复习记录、随记和订阅保存在访客自己的浏览器。本机学习区仍能将复习日期写回 Markdown。代码仓库公开，提交到仓库的文件均可被访客读取。

## 阿里云 ESA Pages

在 ESA 导入本仓库，生产分支选 `esa-site`，根目录使用仓库根目录。构建命令使用 `npm run build`，静态资源目录使用 `./public`，安装命令与函数入口留空。该分支根目录的 `package.json` 只使用 Node 内置模块检查预构建的网页和数据文件，日志末尾应显示 `Static site ready in ./public`。

日常修改提交到 `main`。`Prepare ESA Pages site` 工作流使用 Node 24 和 Python 3.11 构建根路径版本，更新 `esa-site` 后由 ESA 部署。部署配置的源文件位于 `website/deploy/esa.jsonc`。

## 专题封面

首个专题的封面由内置 ImageGen 生成，转换为 [WebP](public/images/frontier-research.webp) 后供网站使用。

> Use case: photorealistic-natural. Make one wide landscape editorial feature photograph for Yida Notes, a Chinese independent technical journal. A real high-end AI compute hall seen in exact one-point perspective: long parallel dark teal server racks, worn graphite metal texture, a central aisle with subtle reflected green light, a small number of realistic dim amber status lights along the racks. Refined magazine photography, cinematic but believable, no HDR, low-key muted ink-green palette from near black to desaturated deep forest teal, fine photographic grain, sharply composed with a center vanishing point and a luminous thin cyan-green line in the upper third. Keep it dark but legible and focused. Image will be cropped to 16:9, make important composition stay in the middle 75 percent of height. No people, no text or typography, no logos, no graphic overlays, no watermark, no orange wash, no fantasy elements.

## 模型图鉴

侧边栏导航指向 `/models/`，首页不重复放入口。全景使用关系地图，点击公司进入同一资料工作区，标签切换谱系、评价与概况、产品与命名、人物、版本动态；只有型号与对比使用弹窗。公司简介不再另复制一份档案。手机采用纵向分支，避免缩小或裁切名称。桌面支持地图拖动、缩放和复位；拖动只更新画布变换，不重绘整页。

全景、型号目录、评测对照、资讯共用公司、场景、地区、开放状态和搜索条件。条件、指标、排序、公司标签、资讯分类和展开项写入 URL，切换视图与浏览器返回保留上下文；最多选择三个型号对比。场景属于共享筛选，不再另设重复页面。

统一维护 `src/data/model-atlas.json`（schemaVersion 4）：

- `companies`：机构、品牌及 `products`（名称、产品类型、用途）。`profile` 包含官方概况 `intro`、一句话编辑评价 `assessment` 与 `review`（相对位置、优势、代价、来源、日期）。产品也包含评价和限制，点击展开。人物包含简短贡献 `bio`、已核实的 `x` 地址（未知为 null）、来源与核对日。人物职位以有日期的原始资料为准，旧资料显式标注；不得推测未公布的负责人。
- `profile.series`：系列名称、任务方向、命名说明和 `modelIds`。每个收录型号必须归入本公司的一个系列；关系地图据此生成，不在组件中手写型号分支。
- `models`：准确型号、官方定位、编辑建议、限制、开放范围、权重状态和来源。`naming` 拆解品牌、系列、版本、后缀；不根据字面猜测厂商未解释的词源。发布时间与核对日期分别记录。
- `evaluations`：同一型号、同一指标保留一个明确配置的快照。`aa` 与 `arena` 分别排序；`cost` / `minutes` 是 AA 评测任务的成本与耗时，不是 token 单价或聊天延迟。缺失值留空，计划开放权重不能写为已开放。
- `sources`：厂商、研究机构或评测机构的原始页面，保留核对日期。`kind` 区分官方原始资料、独立评测、资讯与观察；官方陈述与编辑判断分开显示。
- `nameStories`：仅收录能追溯的命名故事，按公司和系列关联展示。字面词义不能冒充厂商命名动机。
- `releases`：明确前版、日期、逐项变化、编辑解读和证据；公司动态、型号弹窗和新闻复用这份记录。厂商提升数字注明官方报告，没有对照资料就不编增幅。
- `profile.roadmap`：下一版本的公布状态；未公布时型号与时间必须为 null。`milestones` 记录已公布的后续动作，开放权重计划不得冒充下一代发布日期。
- `news`：有日期、公司、型号关联的精选资讯，含新闻摘要、编辑观察、发布来源及具体讨论来源。`readingDesk` 是固定信息源入口。不伪造浏览热度，不把汇总页当作单条消息证据。
- `news.explanation`：展开后解释变化、背景与影响；正文底部不重复列公司和型号索引。`trainingNotes` 收录原始训练复盘与实践文章，保留作者、原文日期、原文发现、阅读提炼、适用范围；旧文不伪装新消息，空公司表示通用方法。
- 公司与型号的 `outsideView`：一段外界看法，明确写独立评测、公开试用分歧或编辑解读；附证据和核对日，不把编辑猜测冒充社区共识。`recent` 是简短动向，型号未知时展示明确标注的公司动向。
- `models.downloads`：官方权重仓库、许可证名称、检查点说明和核对日期。每个 `weights=open` 型号必须有已核实的下载入口，计划开放的型号不放假链接。型号表可直接打开仓库，详情提供更多说明。
- `scenarios`：场景定义；`changes`：有来源的事件；`profile.events`：公司公开动作。模型卡更新不等同模型发布。`updateLog` 保留最近 12 次核对记录。

历史数据单独存入 `src/data/model-atlas-history.json`。评测默认打开有真实历史的 Agent Arena；周/月区间、名次/分数和选中型号保存在 URL。SVG 图表按需加载，不引入图表库。图表、筛选后的榜单仍保留 Arena 全榜名次，不把收录的子集重排成全球名次。

在项目根目录运行 `python3 website/scripts/sync-atlas-history.py` 可导入 Arena 官方 `agent_capability / full / overall` 快照。脚本使用 curl，遵循本机 `HTTPS_PROXY`；`--input` 可导入已下载的原始行，`--as-of YYYY-MM-DD` 指定核对日。数据保留 CC BY 4.0 署名、来源和原始行哈希；完整分页校验失败时不覆盖文件。指标从 2026-11-18 改版后开始，模型名与推理档位严格映射，High 与 xHigh 不拼接。初始导入包含截至 12 月 10 日的 8 次官方快照。新增型号时先核实映射，再更新脚本。

AA 从 2026-12-10 起留本地实测快照，只有观察到的分数、费用与耗时。它不是完整全榜历史，`rank` 为 null；历史不足时页面明确说明。每周核对 AA 后追加同日唯一快照，不将今天的数值回填过去。当前 `evaluations` 必须和各自最新历史快照一致，Arena 可四舍五入到一位小数；数据脚本不会擅自替你更新所有评价文案。

每周一北京时间 09:00 的本机 Codex 任务核对资料，检查后推送 main，由现有工作流同步 GitHub Pages 和 esa-site。网页本身不执行抓取。来源不可用时保留原核对日期并记录缺口，不单独刷新日期伪装更新。超过一周未更新时页面提示时效。

维护后在 website 目录运行 `pnpm check` 与 `pnpm build`；预览通过 `YIDA_BUILD_MODE=preview pnpm exec astro build` 生成。数据校验检查公司、系列、型号、命名、来源、日期、评测口径、资讯关联与未公布版本的空值约束。页面保留静态构建与按需 React 加载，不增加数据库或图形引擎依赖。
