# 怎样检验生成的虚拟世界是否记得你做过什么？
<!--
topic = "人工智能"
created = 2026-11-30
updated = 2026-11-30
-->

改变一个物体或位置，离开后再回来，检查先前的改变是否保留。这样的测试能观察模型在交互过程中的状态一致性。

## 用例子理解

11 月 18 日，Google 将 Genie 4 用于新版 Project Genie，同日 `Genie 4` 进入全球 X 小时榜。用户能边走边改变生成场景。举个测试例子，把一把椅子改成红色，转身绕一圈再回来，检查颜色、位置和朝向。DeepMind 当时给出的连续交互时长约为一分钟。一次短演示能支持的结论也只限于观察到的时间和动作。

## 自测

如果一段录像在每一帧都很逼真，怎样验证它能对用户操作作出一致反应？

<details>
<summary>展开参考答案</summary>

从相近起点施加不同动作，比较后续结果，再返回原处检查状态能否保持。单条事先录好的路径覆盖不了这些分支。

</details>

## 来源

核对日期为 2026-11-30。榜单日期按 UTC，名次取自当日快照。

- [11 月 18 日全球小时榜](https://twitter-trends.snaplytics.io/2026-11-18/)
- [Google 产品更新](https://blog.google/innovation-and-ai/models-and-research/google-deepmind/genie-4-now-available-project-genie/)
- [DeepMind 能力与限制](https://deepmind.google/models/genie/)

## 迭代记录

- 2026-11-30　结合Genie 4 公开演示整理判断依据和自测题。
