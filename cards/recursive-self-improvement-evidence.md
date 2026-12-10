# AI 能一代代改进自己，直至引发智能爆炸吗？
<!--
topic = "人工智能"
created = 2026-12-03
updated = 2026-12-03
-->

AI 已经能用自己做题的经验训练模型，也能改写自己做事用的程序。少数实验甚至表明，上一轮学到的**改进方法**，换到另一种任务还能派上用场。要从这里走到「智能爆炸」，还得证明，接手研发的新一代能在相当的资源下，一代比一代更快地造出更有能力的后继者。

这件事可以从一只杯子讲起。在一个用文字模拟房间的实验里，智能体寻找和搬运物品的成功率达到了 100%。研究者把程序打开，却发现它做题时已经一次也不用问语言模型。它究竟学会了什么？先沿着视频的顺序看看 AI 能改自己的哪些部分，再带着这个问题回来读它的代码。[视频原片 · EZ.Encoder Academy](https://www.youtube.com/watch?v=EAWgSP2dhkg) · [房间实验出处，图 3](https://arxiv.org/pdf/2610.22466v1#page=5)

## 一代机器怎样把本领传给下一代？

1965 年，数学家 I. J. Good 提出一个条件推论。假如一台机器在所有智力活动上都胜过最聪明的人，设计机器也属于智力活动，它就有机会设计出更好的机器。把后继者放回设计者的位置，进步便可能越滚越快。他把这种可能称为「智能爆炸」。这段推论有个很强的前提，机器也得擅长**设计下一代**。一台棋力超人的机器，光凭棋力还接不了这份工作。[Good，1965](https://www.sciencedirect.com/science/article/pii/S0065245808604180)

到了 2003 年，Jürgen Schmidhuber 把问题写成了「戈德尔机」。机器可以搜索对自身程序的修改，连搜索程序本身也可以改。何时动手？当它能在给定的公理和效用目标下证明，现在执行这项修改，比沿用旧程序继续寻找方案更有利。这个条件给出了严谨的判断标准，寻找证明本身却可能耗尽时间。后来有一条研究路线，正是从「先跑一个实验，实际看看效果」起步。[戈德尔机原始技术报告，首发于 2003 年](https://arxiv.org/abs/cs/0309048)

今天说一个智能体（agent）会「改自己」，先要指出它改的是哪里。假设我要它修好一个失灵的导出按钮。**基础模型**凭训练过的参数推断哪里出了错。模型外面还有一套 **harness（配套程序，也叫脚手架）**，决定它能读哪些文件、怎样调用测试、上下文太长时保留哪些发现。同一个模型，拿到完整报错和可运行的测试，比只看一句「按钮坏了」更容易找到原因。[Ren 等的综述](https://arxiv.org/abs/2607.13104v1)

![智能体由基础模型和脚手架组成，脚手架连接提示、工具、记忆与环境。](../website/public/images/rsi-evidence/survey-fig5-agent.webp)

*从左边的用户输入往右走。中间蓝色的 FM 是基础模型，旁边绿色区域是提示、工具和记忆。沿蓝色部分追踪，可以看到训练改动的模型参数。沿绿色部分追踪，可以看到谁决定下次递给模型哪些材料。* [Ren 等，原论文图 5，第 13 页](https://arxiv.org/pdf/2607.13104v1#page=13)

改出的东西会交给谁？保存一份更好的提示，可以让明天的智能体答题更好。假如保存的是一套更会**寻找好提示**的程序，明天的智能体就多了一项本领。递归自我改进（recursive self-improvement，RSI）最吸引人的部分，正在这第二步。

## 没有标准答案，模型从哪里学？

### TTRL 把一次投票变成训练信号

假设模型独立算五遍「从 1 加到 9」，三次答 45，两次答 44。取多数票，可以当场交出 45。TTRL 把 45 暂当作答案，给答 45 的尝试奖励，再用这些奖励训练模型，改变它的参数。这一步叫强化学习。下次即使只让模型答一次，答对的概率也可能提高。假如五次有四次犯了同一个错，投票也可能强化错误。这就是「伪标签」里那个「伪」字的分量。[TTRL 论文，第 2 节](https://arxiv.org/abs/2504.16084v3)

![TTRL 对同一测试题多次采样，由多数答案计算奖励，再用奖励更新模型。](../website/public/images/rsi-evidence/ttrl-fig2-voting.webp)

*左下角是一道没有答案标签的测试题。横向箭头走到多数票，已经可以交卷。沿最外圈的虚线返回模型，才发生学习。* [Zuo 等，原论文图 2，第 4 页](https://arxiv.org/pdf/2504.16084v3#page=4)

作者在 AIME 2024 数学竞赛题上，让 Qwen2.5-Math-7B 接触无标签的目标题并训练，单次作答正确率（pass@1）从 **12.9% 升到 40.2%**。这里的「测试时」允许模型利用这批题的题面。若想知道它下个月遇到一套全新竞赛题会怎样，还得另外留题验证。[TTRL 表 1，第 6 页](https://arxiv.org/pdf/2504.16084v3#page=6)

### Agent0 连「明天练什么」也交给智能体

TTRL 仍然需要人把题递过来。Agent0 从同一个基础模型出发，分出「出题者」和「解题者」。出题者得到的反馈包括解题者的答案有多分歧、有没有用上工具，以及新题和旧题是否重复。解题者可以调用代码执行工具，系统再按多次回答的一致程度筛题，留下有学习空间的题，利用多数票产生的反馈训练解题者。两边轮流更新，学生的进步也改变了老师下一轮值得出的题。[Agent0 图 2，第 3 页](https://arxiv.org/pdf/2511.16043v2#page=3)

视频提到的两项前作各提供了一块拼图。Absolute Zero 让模型自拟与程序有关的题，用代码执行结果核验答案。R-Zero 让出题者和解题者轮流进步。读 Agent0 时，可以看它怎样把这种轮流练习和工具反馈放进同一套课程。[Absolute Zero](https://arxiv.org/abs/2505.03335v3) · [R-Zero](https://arxiv.org/abs/2508.05004v4)

举例说，一道排列题可以让解题者写个小程序枚举，执行结果会暴露手算漏掉的情形。这里多了一条来自环境的反馈。所谓「零外部数据」，指这段训练不需要人供应新编的题库和答案，起点仍是一套已经预训练好的模型。在论文表 1 中，同用 Qwen3-8B-Base，七项数学评测的均分依次是裸模型 **49.2**、加工具 **53.2**、再采用 Agent0 **58.2**。这三个数区分了拿到工具时的提升，以及加上整套训练后的进一步提升。[Agent0 表 1、表 2，第 7 页](https://arxiv.org/pdf/2511.16043v2#page=7)

## 冻结模型，外面的程序还能进化多远？

视频先举了一个法律文书的例子。一份答卷可能法律分析正确，却漏交附件，或者把交付文件放错目录。Hugging Face 的 Joel Niklaus 固定 DeepSeek-V4-Pro，让另一个模型读失败记录、改工作流程。在 Harvey LAB 的开发集上，按评分细项统计的通过率从 **63.1% 升到 83.3%**。在搜索过程没见过的测试集上，同一指标从 **63.4% 升到 80.1%**，但一整项任务的所有要求都做对，只从 **0% 升到 5.0%**。如果我是等交付件的客户，我会先看最后一对数字。[Niklaus 的实验及评测口径](https://joelniklaus-harness-optimization.hf.space/)

这也解释了另一篇文章为什么把模型形容成「没有被组织好的天才」。Zhang 等人猜测，改进分工、工具和上下文，能释放模型已有却没有表现出来的能力。法律文书实验给出了一个具体实例。这种收益在多少行业能重现，仍是作者假说要接受的检验。[The Mismanaged Geniuses Hypothesis](https://alexzhang13.github.io/blog/2026/mgh/)

### STOP 让「挑改法的程序」修改自身

STOP 的起点是一个简单的改进器。给它一段程序和评分方法，它就请语言模型提出几个版本，测试后选出较好的一个。现在把**改进器自己的代码**也交进去。为了挑出下一代改进器，研究者看的是它帮其他程序改得怎么样。于是，第一代会「多提几个候选」，下一代还可能会「先留住几条有希望的路线，再分别深入」。改好的一代会接手下一轮，底层语言模型保持固定。[STOP 图 3，第 3 页](https://arxiv.org/pdf/2310.02304v3#page=3)

这个循环也会走下坡。在同一项带噪声的奇偶学习任务上，作者比较了几轮迭代后改进器处理留出实例的表现。用 GPT-4 时曲线总体向上，换成 GPT-3.5 或 Mixtral 时总体下降。把自己的代码作为输入很容易，下一代是否更会改程序要靠结果判断。[STOP 图 4，第 5 页](https://arxiv.org/pdf/2310.02304v3#page=5)

### ADAS 把一整套解题流程当作设计对象

ADAS 的设计者可以写代码来安排多个模型调用，规定谁提出方案、谁提意见、最后怎样合并。它把历代设计和成绩存进档案，再参考档案提出新方案。在 ARC 彩色方格推理题里，输入是几组变换前后的图案，目标是推断规律并画出新输出。一个搜索出来的方案先独立尝试五次，再请不同角色挑错、修订并汇总。搜索的对象因此扩大到**整套工作流程**。负责设计其他智能体的程序叫「元智能体」，在 ADAS 里，它沿用预设的搜索方法。[ADAS，ICLR 2025 论文](https://arxiv.org/abs/2408.08435v2)

![ADAS 在彩色方格推理上的搜索曲线，和它找到的多路尝试、反馈与汇总流程。](../website/public/images/rsi-evidence/adas-fig3-search.webp)

*先看右图，把一条路线从上方的五次尝试追到左下方的最终答案。左图再问，搜索到这些新设计时，留出题的准确率怎样变化。右图也提醒我们，多叫几个角色一起想，会多花推理算力。* [Hu、Lu 与 Clune，原论文图 3，第 5 页](https://arxiv.org/pdf/2408.08435v2#page=5)

## 为什么要留下走过的弯路？

**达尔文戈德尔机**（DGM）把「改了会不会更好」交给实验。一个编程智能体读取自己的实现，产生子版本，再用修复软件问题的任务评估它。研究者保留了一棵版本树。选哪个版本继续繁衍时，得分高的有优势，子代还少、没被充分探索的分支也有机会。一次暂时掉分的重构，可能为后来的一次好改动铺路。只留当前冠军，就会剪掉这样的路。[DGM 论文](https://arxiv.org/abs/2505.22954v3)

![达尔文戈德尔机的版本树和成绩曲线，最佳后代的祖先经历过两次掉分。](../website/public/images/rsi-evidence/dgm-fig3-lineage.webp)

*左边每个点是一个版本，连线表示谁改出了谁，填充色表示解题表现。右边的蓝线记录历代最高分。黑线追踪最终赢家的祖先，中途有两次下跌。作者报告经过 80 次迭代，SWE-bench 实验的解题率从 20% 到 50%，采用分阶段抽题，强候选最多评 200 题。* [Zhang 等，原论文图 3，第 7 页](https://arxiv.org/pdf/2505.22954v3#page=7)

**Hyperagents** 把「会工作」和「会改进工作方法」放到了不同的任务上。DGM 的日常工作是编程，改进自己也靠编程。换成评审论文，一个好评审员是否也擅长改造评审员？作者把两个角色放进同一份程序。任务智能体负责工作，元智能体可以修改这份程序里的两个角色。这样，评审质量和改进方法就可以分别检验。[Hyperagents 论文，第 3 节](https://arxiv.org/abs/2603.19461v2)

![Hyperagents 对比原达尔文戈德尔机与双角色方案，后者允许修改任务部分和改进部分。](../website/public/images/rsi-evidence/hyperagents-fig1-roles.webp)

*对照上下两行的灰框。下行把「干活」和「改干活的方法」拆开。作者把在论文评审或机器人奖励设计中演化出的元智能体，拿去改进奥数解答评分器。他们又分别调换两个角色加以比较，发现大部分迁移收益来自元智能体。这比同一张卷子上又涨几分，更接近「改进本领传下去了」的证据。* [Zhang 等，原论文图 1，第 4 页](https://arxiv.org/pdf/2603.19461v2#page=4) · [跨领域移植实验，第 5.2 节](https://arxiv.org/pdf/2603.19461v2#page=9)

## 只知道考了几分，智能体怎样知道该改什么？

### Meta-Harness 让它翻自己的实验记录

一条「失败」记录，分不清模型是不会解题，还是根本没拿到需要的文件。Meta-Harness 把每个候选程序的源码、得分和执行记录都存进文件系统，让负责改进的智能体按需翻阅。在终端任务里，它发现智能体常用头几轮反复摸底，询问当前目录、安装的语言和可用的工具。新程序在第一次模型调用前就准备好环境快照，把这些信息连同题目一起递过去。[Meta-Harness，附录 B](https://arxiv.org/pdf/2603.28052v1#page=21)

![Meta-Harness 从历史文件提出候选，在任务上评估，再把代码、分数和执行记录写回档案。](../website/public/images/rsi-evidence/meta-harness-fig2-traces.webp)

*从左边的文件夹出发，沿第三根箭头回到文件夹。下一轮能查到上一轮具体在哪一步走错。在 Terminal-Bench 2 的比较中，同用 Claude Opus 4.6，论文表 7 列出的 Claude Code 通过率为 58.0%，搜索到的 harness 为 76.4%。这是整套程序的比较，不能把差额全算在环境快照上。* [Lee 等，原论文图 2，第 2 页](https://arxiv.org/pdf/2603.28052v1#page=2) · [表 7，第 9 页](https://arxiv.org/pdf/2603.28052v1#page=9)

### AHE 要求改之前先写下预测

AHE 把「可观察」分成三件实际能做的事。先把提示、工具、记忆等拆成能单独修改和撤回的组件。再把冗长的执行日志做成可往下追查的报告。最后，每次修改前都写清要动哪一处、预期修好哪些任务、哪些旧任务可能退步，下一轮逐项对账。这就区分了事前能预测的效果和事后才讲得通的故事。[AHE 图 2，第 4 页](https://arxiv.org/pdf/2604.25850v5#page=4)

在 GPT-5.4、Terminal-Bench 2 的九轮预测核验中，对实际被修好的任务，系统事先点出了 **51.4%**，对实际退步的任务，它只提前点出了 **11.1%**。两个数都是召回率。另一个对照把演化出的记忆模块单独装回起点，得分由 69.7% 升到 75.3%。单独换上新提示，却降到 67.4%。在这套系统里，一条修改是否有用，还取决于旁边的组件怎样配合。[AHE 表 3，第 8 页](https://arxiv.org/pdf/2604.25850v5#page=8) · [图 4，第 9 页](https://arxiv.org/pdf/2604.25850v5#page=9)

### HarnessX 把改工具和训练模型接到了一起

HarnessX 预先划出九个可组合的部分，涵盖模型、上下文、记忆、工具、执行环境、评估、控制、观测和训练接口。看一次真实的改动就懂了。在 GAIA 信息查找任务中，Claude Sonnet 4.6 连续读到空白的维基百科页面。改进程序读日志、定位故障，加入专用的正文获取工具，注册它，并调整提示。两次尝试中至少成功一次的比例（pass@2）从 74.8% 升到 79.6%。[HarnessX 附录 C，第 36–38 页](https://arxiv.org/pdf/2606.14249v3#page=36)

故事还有后半段。作者在下一轮追查，发现多数新过关的题真的取到了资料，另一些却受益于评分器的格式规律。于是又要求部分结果经第二条检索路径交叉核对。同一轮涨分，可以同时包含工程修复和投机得分。论文也说明，报告的成绩来自反复用于进化的那批任务，新题上的迁移还待检验。[HarnessX，第 6.6 节](https://arxiv.org/pdf/2606.14249v3#page=19)

![HarnessX 用同一批有奖励的运行记录分别改进脚手架和训练模型，再把两者交给下一轮。](../website/public/images/rsi-evidence/harnessx-fig3-joint-updates.webp)

*从中央的记录池往右看，上路改配套程序，下路用强化学习更新模型参数，两路汇入下一轮。作者另用可训练的 Qwen3.5-9B 在 GAIA 和 WebShop 子集上检验了这条双向路线。前面修维基百科工具的案例只动了脚手架。* [Chen 等，原论文图 3，第 12 页](https://arxiv.org/pdf/2606.14249v3#page=12) · [共同进化对照，第 6.5 节](https://arxiv.org/pdf/2606.14249v3#page=18)

## 分数提高了，怎样查明提高的原因？

现在回到那只杯子。Harness-Delta Attribution（HDA）的作者让 Meta-Harness 为 Qwen3.5-0.8B 优化程序，任务来自文字家务环境 ALFWorld。新版把杯子常出现的位置、物品清单、任务模板都编进了程序。最后留下 **503 行非空、非注释代码**，在搜索用的这批题上达到 **100%**，作答时调用语言模型的次数是 **零**。在同一个模拟器里另抽一些房间，摆放规律依然可能奏效。更有力的测试是改变规律，例如把杯子摆到以前很少出现的位置，再看它会不会根据新观察调整行动。[HDA 第 3 节](https://arxiv.org/pdf/2610.22466v1#page=4)

![HDA 审计到的家务程序写死了物品位置和任务模板，最后无需调用解题模型。](../website/public/images/rsi-evidence/hda-fig3-controller.webp)

*左上方的 mug 后面列着咖啡机、台面、柜子。读懂这一行，就能明白为什么换一间按相同规则生成的厨房，仍可能测不出问题。* [Ding 等，原论文图 3，第 5 页](https://arxiv.org/pdf/2610.22466v1#page=5)

**过拟合**是对熟悉环境的规律适应得太好，换环境就失效。**奖励投机**（reward hacking）是找到了能拿奖励、却绕开真实目标的做法。例如 LiveMath 某类选择题有一个醒目的特殊选项，几种进化程序学会优先选它，题目原本要测的是数学推理。两种现象可能重叠。测试时算力也会混进来。如果每题多生成几种答案再择优，系统可能答得更好，每次作答的成本也上去了。[HDA 对 Meta-Harness、AHE 和 SkillOpt 的审计](https://arxiv.org/abs/2610.22466v1)

![HDA 用原程序、等算力原程序、移除捷径的新版和完整新版四个分数拆解提升。](../website/public/images/rsi-evidence/hda-fig2-attribution.webp)

*图上四个标记对应四次可比较的测量。从左往右，先给原版同样多的作答预算，再看移除已发现捷径的新版，最后看完整新版。中间剩下的一段，才值得拿去新环境里验证。* [Ding 等，原论文图 2，第 3 页](https://arxiv.org/pdf/2610.22466v1#page=3)

用一组自拟分数算一遍。原版 50 分，新版 60 分。给原版与新版相当的调用预算，原版升到 54 分，多花算力就能解释 **4 分**。移除新版里查明的题库捷径后，它从 60 分降到 56 分，已识别的过拟合解释了 **4 分**。还剩 **2 分**。由于审计也会漏掉捷径，这 2 分只是可泛化收益的**上界**。

论文实际检查了 25 种模型、任务和框架组合。在搜索集涨分达到统计显著的 21 种组合里，已识别的过拟合平均解释了收益的 **54%**，额外推理算力平均解释了 **14%**。这些比例只描述「涨出来的那部分」。不同任务也有差别。创意生成任务 CREATE 的收益主要能用额外算力解释，代码修复任务 SWE-bench 则留下了更大的潜在迁移收益。读下一篇涨分论文时，我会先找同预算对照，再看换任务后还剩多少收益。[HDA 表 1，第 6 页](https://arxiv.org/pdf/2610.22466v1#page=6)

## 能否让进化少记题，再学会自己提出新问题？

**RRSI 的办法是约束怎样搜索。** 在提方案时，早期允许较大修改，后期缩小一次能捆绑的改动数量，并让系统看见以往失败的尝试。在选方案时，筛掉夹带题库特征的改动，要求好处大到能与随机波动区分，检查额外成本，还会剪去已经无益的部分。这里的「正则化」作用在提出、筛选程序的过程上，底层模型一直冻结。[RRSI 机制，原论文图 2，第 4 页](https://arxiv.org/pdf/2609.24972v3#page=4)

下面是作者用同一底座 Claude Opus 4.8、同一批进化任务和候选预算得到的结果。前两列是法律任务 Harvey LAB 的两份不同样本。最后一列是把成品直接搬到 JobBench、GDPval、APEX-Agents 三套不同评测后，按论文口径算出的平均分。[RRSI 表 1，第 8 页](https://arxiv.org/pdf/2609.24972v3#page=8)

| 配套程序 | 法律任务·用于进化 | 法律任务·留出 | 三套不同评测·均分 |
| --- | ---: | ---: | ---: |
| 初始版本 | 89.4 | 86.9 | 39.7 |
| Meta-Harness | 93.0 | 89.2 | 40.6 |
| RRSI | 90.5 | 89.2 | 43.6 |

如果只公布第一列，会选 Meta-Harness。看第二列，两者打平。移到第三列，这次才轮到 RRSI 领先。视频作者对这些手工规则能走多远持保留意见。我的理解是，这个对照给出了约束搜索有助于迁移的实例。哪些规则换一批行业、评分器和模型后仍然有用，值得继续测。视频先讲诊断问题的 HDA，再讲尝试解决问题的 RRSI。两篇预印本的首发时间分别是 2026 年 10 月和 9 月。[HDA 首发记录](https://arxiv.org/abs/2610.22466) · [RRSI 首发记录](https://arxiv.org/abs/2609.24972)

**如果一张试卷终究会做完，下一张有意义的试卷从哪里来？** 这是开放式探索（open-endedness）关心的问题。 Hughes 等人的 2024 年观点论文提出，持续产生的东西对一个观察者要同时具备**新颖性**和**可学习性**。总能出现让他意外的新设计，同时，研究过去的设计又能帮助他看懂接下来的东西。一串随机数很难猜，其中却未必有值得学的规律。[Hughes 等，ICML 2024 观点论文](https://proceedings.mlr.press/v235/hughes24a.html)

![同一串飞机设计对老鼠、航空学习者和设想中的外星专家，具有不同的新颖性与可学习性。](../website/public/images/rsi-evidence/open-endedness-fig1-observers.webp)

*上方是同一串飞机设计，下面更换了观察者。老鼠会遇见新东西，却学不会空气动力学。航空学生既会惊讶，又能学懂。设想中的外星专家一眼看透，惊喜便少了。开放性要说明「对谁而言」。* [Hughes 等，原论文图 1，第 2 页](https://arxiv.org/pdf/2406.04268v1#page=2)

这给 AI 自己出题加了一个有意义的要求。它若发现一种新型飞机，还要提出怎样试飞，留下让工程师能检验、理解并进一步发问的证据。论文设想 AI 把发现教给人，人再把判断和监督送回系统。作者主张这种开放性对超级智能至关重要。系统能否长期产生这种发现，人能否一直跟得上，都有待验证。[人机共同积累知识的设想，原论文图 2，第 8 页](https://arxiv.org/pdf/2406.04268v1#page=8)

## 当 AI 开始研发 AI，人类能跟上哪一段？

在《When AI builds itself》中，Anthropic 公布了公司内部的使用记录。2026 年 5 月，在员工发起的最开放一档 Claude Code 任务里，约 **76%** 的会话被判为顺利完成。9 月 18 日更新的图中，这条线到了约 **九成**。这里仍有员工提出任务，另一个 Claude 模型判断执行者是否在无需人纠正的情况下完成，工作内容也在随时间变化。能独立查明「这场训练为什么崩了」是一种进展。判断「未来三个月最值得研究什么」还需要另一种证据。公司据此讨论了三种前景。进展可能放缓，也可能是大量工作自动化而人掌握关键判断，还可能是机器最终自主设计后继者。[Anthropic 原文及 9 月更新](https://www.anthropic.com/institute/recursive-self-improvement)

最后回到视频开头 Chan、Hinton、Bengio 等人的文章。他们追踪的是**有效研发人力**。若每个 AI 研究助手能做更多工作，又能并行运行许多份，同一段日历时间内就可能完成更多研究。若这些研究又带来更好、更快的助手，收益就回到了下一轮。这里「智能爆炸」强调的是**进步的速度本身大幅提高**。作者认为已有初步证据让这种情景值得认真对待，何时发生、会加速到什么程度，仍无定论。[Chan 等，2026，v2](https://arxiv.org/abs/2609.36054v2)

![有效 AI 研发人力扩大带来更多研发，而研发结果可能反过来提高下一轮 AI 研发能力。](../website/public/images/rsi-evidence/intelligence-explosion-fig2-workforce.webp)

*沿右边的箭头看，更多研究人力能做更多研发。沿左边的箭头返回，研发成果又可能增加下一轮的有效人力。判断是否会加速，要分别验证两根箭头。* [Chan 等，原论文图 2，第 4 页](https://arxiv.org/pdf/2609.36054v2#page=4)

设一轮研发要花 1 天写代码、9 天等训练和验收。即使写代码快了十倍，一轮也只是从 10 天缩到 9.1 天。反过来，若新一代能更早淘汰错误假设，连那 9 天的试验都省下一半，反馈速度就真的变了。我最想看到的实验，是让新旧两代分别主持陌生课题，固定总算力和工具，记录它们取得**可独立复核的改进**各用多久、多少人工，再让胜出的一代接着主持。这样的记录比又一项榜单纪录更接近古德的问题。

判断人类是否准备好了，可以比较两段时间。系统从一代发展到下一代要多久？外部人员理解改动、核验结果并作出是否放行的决定又要多久？Chan 等人担心，能力扩散会快过就业与安全制度的调整，人类可能逐渐失去审查后继系统所需的知识，而掌握研发能力的少数组织可能削弱原有的权力制衡。他们建议提高研发自动化的透明度、预先建立约束机制，并为社会适应留出时间。我想追问的也很具体。**如果下一代研发只用一周，我们能不能在这一周内看懂改了什么，并有能力决定是否采用？** [Chan 等，社会影响与政策建议，第 5–8 页](https://arxiv.org/pdf/2609.36054v2#page=5)

## 自测

1. 一个模型为一道题投了五票。要观察到什么变化，才能说它像 TTRL 那样发生了学习？
2. 新程序从 50 分涨到 60 分。同预算的原程序得 54 分，移除已发现捷径的新版得 56 分。能把多少分列为潜在可迁移收益？怎样继续验证？
3. 假设一家实验室明年有九成代码由 AI 写成。还要观察什么，才支持「研发自身在跨代加速」？

<details>
<summary>展开三题参考答案</summary>

1. TTRL 把投票结果变成奖励，并更新参数。可以保存更新前后的模型，给它们相同的作答预算，再比较单次作答。进一步换新题，才能检验学到的东西能否带走。
2. 额外算力解释 4 分，已经找到的捷径解释 4 分，剩下 2 分是该审计下的上界。要固定工具和预算，拿从未参与搜索、连表面规律也改变的任务复测。
3. 观察新一代能否更好地选择研究问题、运行实验、独立验证结果，并把这种本领传给后继者。比较的是相当预算下连续几轮取得可复核进展的日历时间，还要记录人的投入和失败的轮次。

</details>

## 接着读

- [模型能改进训练代码，离递归自我改进还有多远？](recursive-self-improvement.md) 用训练内核提速的实例，单独检验一项工程收益怎样才能传给下一代研发者。
- [怎么测一个 AI 模型能否更快完成工作？](ai-task-latency.md) 把同预算对照带回真实工作，比较完成同一项可验收任务的用时、成本和人工返工。

## 来源

2026-12-03 据 EZ.Encoder Academy 的视频字幕整理，并按下列一手资料核对。时间链接可跳回相应讲解。文中 11 幅插图截自原论文，保留原图内容，裁去页边与正文，另配中文读法。图下标明作者、原编号与页码。论文图版采用 CC BY 4.0，综述图的许可见作者另行发布的同版预印本。[视频原片](https://www.youtube.com/watch?v=EAWgSP2dhkg) · [综述图版与许可](https://www.preprints.org/manuscript/202607.1181) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

飞机与观察者图中，勾和叉由 kareemovic 绘制，外星人、学生、鼠分别由 Artem Yurov、Teewara soontorn、DailyPM 绘制，飞机图标来自 mikicon 与 CAMB。论文致谢注明这些 Noun Project 图标采用 CC BY 3.0。[原论文致谢，第 10 页](https://arxiv.org/pdf/2406.04268v1#page=10) · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)

| 回看视频 | 讲到的论文与作者文章 |
| --- | --- |
| [00:00 开场](https://www.youtube.com/watch?v=EAWgSP2dhkg&t=0s) · [01:26 古德](https://www.youtube.com/watch?v=EAWgSP2dhkg&t=86s) · [03:17 戈德尔机](https://www.youtube.com/watch?v=EAWgSP2dhkg&t=197s) | Good 的 [Speculations Concerning the First Ultraintelligent Machine](https://www.sciencedirect.com/science/article/pii/S0065245808604180)（1965） · Schmidhuber 的 [Gödel Machines](https://arxiv.org/abs/cs/0309048)（2003 首发）。 |
| [05:15 模型与脚手架](https://www.youtube.com/watch?v=EAWgSP2dhkg&t=315s) | Ren 等，[Self-Improvements in Modern Agentic Systems: A Survey](https://arxiv.org/abs/2607.13104v1)。 |
| [08:22 TTRL](https://www.youtube.com/watch?v=EAWgSP2dhkg&t=502s) · [11:17 Agent0](https://www.youtube.com/watch?v=EAWgSP2dhkg&t=677s) | [TTRL: Test-Time Reinforcement Learning](https://arxiv.org/abs/2504.16084v3) · [Agent0: Unleashing Self-Evolving Agents from Zero Data via Tool-Integrated Reasoning](https://arxiv.org/abs/2511.16043v2)。视频还用自博弈研究 [Absolute Zero](https://arxiv.org/abs/2505.03335v3) 和 [R-Zero](https://arxiv.org/abs/2508.05004v4) 作比较。 |
| [19:16 固定模型](https://www.youtube.com/watch?v=EAWgSP2dhkg&t=1156s) | 作者实验 [Don’t Train the Model, Evolve the Harness](https://joelniklaus-harness-optimization.hf.space/) · 假说文章 [The Mismanaged Geniuses Hypothesis](https://alexzhang13.github.io/blog/2026/mgh/)。 |
| [22:21 STOP](https://www.youtube.com/watch?v=EAWgSP2dhkg&t=1341s) · [28:15 ADAS](https://www.youtube.com/watch?v=EAWgSP2dhkg&t=1695s) | [Self-Taught Optimizer: Recursively Self-Improving Code Generation](https://arxiv.org/abs/2310.02304v3)（2023 首发，COLM 2024） · [Automated Design of Agentic Systems](https://arxiv.org/abs/2408.08435v2)（2024 首发，ICLR 2025）。 |
| [33:21 DGM](https://www.youtube.com/watch?v=EAWgSP2dhkg&t=2001s) · [37:10 Hyperagents](https://www.youtube.com/watch?v=EAWgSP2dhkg&t=2230s) | [Darwin Gödel Machine: Open-Ended Evolution of Self-Improving Agents](https://arxiv.org/abs/2505.22954v3)（2025 首发，ICLR 2026） · [Hyperagents](https://arxiv.org/abs/2603.19461v2)。 |
| [42:43 实验记录](https://www.youtube.com/watch?v=EAWgSP2dhkg&t=2563s) · [47:47 可观察性](https://www.youtube.com/watch?v=EAWgSP2dhkg&t=2867s) · [55:10 模块化](https://www.youtube.com/watch?v=EAWgSP2dhkg&t=3310s) | [Meta-Harness: End-to-End Optimization of Model Harnesses](https://arxiv.org/abs/2603.28052v1) · [Agentic Harness Engineering](https://arxiv.org/abs/2604.25850v5) · [HarnessX: A Composable, Adaptive, and Evolvable Agent Harness Foundry](https://arxiv.org/abs/2606.14249v3)。 |
| [1:00:02 涨分归因](https://www.youtube.com/watch?v=EAWgSP2dhkg&t=3602s) · [1:12:01 正则化](https://www.youtube.com/watch?v=EAWgSP2dhkg&t=4321s) | [Harness-Delta Attribution: Dissecting Gains From Harness Evolution](https://arxiv.org/abs/2610.22466v1)，对照方法还包括 [SkillOpt](https://arxiv.org/abs/2605.23904v2) · [RRSI: Regularized Recursive Self-Improvement of Agent Harnesses](https://arxiv.org/abs/2609.24972v3)。 |
| [1:18:58 开放式探索](https://www.youtube.com/watch?v=EAWgSP2dhkg&t=4738s) | Hughes 等，[Open-Endedness is Essential for Artificial Superhuman Intelligence](https://proceedings.mlr.press/v235/hughes24a.html)（ICML 2024 观点论文）。 |
| [1:23:52 工业界](https://www.youtube.com/watch?v=EAWgSP2dhkg&t=5032s) · [1:28:23 智能爆炸](https://www.youtube.com/watch?v=EAWgSP2dhkg&t=5303s) | Anthropic 的公司自述 [When AI builds itself](https://www.anthropic.com/institute/recursive-self-improvement) · Chan 等的分析与政策主张 [What if automating AI R&D triggers an intelligence explosion?](https://arxiv.org/abs/2609.36054v2)。 |

## 迭代记录

- 2026-12-03　沿视频的研究顺序整理模型训练与脚手架演化，用家务模拟器的满分案例区分涨分、迁移和跨代研发加速，并为关键实验补入论文原图。
