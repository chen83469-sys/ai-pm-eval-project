# AI 功能评测台 V2 方案

## 1. V2 目标

把当前的“单次评测 demo”升级成一个更像正式产品的 AI 功能实验与决策台。

V2 关注的不是“再多生成几次”，而是让用户持续回答下面这些问题：

- 当前测的是哪个 Prompt 版本
- 当前用的是哪份测试集
- 这次优化相比上一版是变好了还是变差了
- 哪些失败模式一直没有被解决
- 当前版本是否具备上线条件

一句话定义：

`一个帮助 AI PM 管理 Prompt 版本、测试集版本、实验记录和上线判断的评测工作台`

---

## 2. 核心升级方向

### 2.1 从单次评测升级成实验闭环
V1 更像：

`场景定义 -> 运行一次评测 -> 输出一份报告`

V2 升级为：

`场景 -> Prompt 版本 -> 测试集 -> 实验运行 -> 结果对比 -> 上线决策`

### 2.2 从“生成内容”升级成“沉淀资产”
V2 的核心不是多几个按钮，而是沉淀三类资产：

- Prompt 版本资产
- 测试集资产
- 实验结果资产

### 2.3 从“看总分”升级成“看变化”
V2 要支持：

- 新旧 Prompt 对比
- 不同模型对比
- 回归案例是否修复
- 是否新增 blocker

---

## 3. V2 用户价值

### 3.1 对用户的直接价值
- 不再重复手动拼 Prompt 和 case
- 能复用过去的测试集和失败案例
- 能快速判断这次优化是否真的有效
- 能把评测结果转成上线建议，而不只是看一个分数

### 3.2 对 AI PM 面试的价值
V2 更能体现这些能力：

- 版本化思维
- 实验设计能力
- 评测数据管理能力
- 风险与上线判断能力
- 持续迭代而不是一次性 demo 的能力

---

## 4. 信息架构

V2 建议从当前 4 页扩展为 6 个模块：

1. 场景
2. Prompt 版本
3. 测试集
4. 实验运行
5. 结果对比
6. 上线决策

模块关系：

`Scenario -> PromptVersion -> EvalDataset -> ExperimentRun -> Comparison -> LaunchDecision`

---

## 5. 模块设计

## 5.1 场景模块

### 目标
把一个业务问题定义成持续可实验的 AI 功能场景。

### 新增字段
- 场景 ID
- 场景名称
- 场景描述
- 业务目标
- 成功指标
- 风险等级
- 默认 Prompt 版本
- 默认测试集版本
- 当前状态：草稿 / 实验中 / 候选上线

### 页面重点
- 继续保留场景定义表单
- 增加场景卡片概览
- 增加“最近一次实验结果”入口

---

## 5.2 Prompt 版本模块

### 目标
让 Prompt 不再只是编辑框，而是可管理、可比较的版本对象。

### 数据对象
- PromptVersion ID
- 所属场景 ID
- 版本号
- 修改说明
- systemPrompt
- inputSchema
- outputSchema
- guardrails
- fallbackPolicy
- createdAt
- createdBy

### 核心能力
- 保存为新版本
- 标记当前生效版本
- 查看版本差异
- 从评测建议一键生成新版本

### 页面重点
- 左侧版本列表
- 右侧版本详情
- 顶部 Diff 视图入口

---

## 5.3 测试集模块

### 目标
把当前散落的测试案例升级成可复用的数据集。

### 数据对象
- EvalDataset ID
- 所属场景 ID
- 数据集名称
- 数据集版本
- 数据集类型：基础集 / 边界集 / 回归集
- 创建来源：AI 生成 / 人工创建 / 失败案例沉淀
- 覆盖标签
- case 数量
- createdAt

### 测试案例字段
- caseId
- datasetId
- caseType
- title
- userInput
- contextData
- expectedBehavior
- tags
- source
- priority
- isRegression

### 核心能力
- 保存当前 case 列表为数据集
- 从失败案例加入回归集
- 为 case 打标签
- 按标签筛选

---

## 5.4 实验运行模块

### 目标
把“点一次运行评测”升级成一次可追溯的实验。

### 数据对象
- ExperimentRun ID
- 场景 ID
- PromptVersion ID
- EvalDataset ID
- targetProvider
- targetModel
- evaluatorProvider
- evaluatorModel
- runStatus
- startedAt
- finishedAt
- summaryScore
- readiness

### 每次实验记录内容
- 本次使用的 Prompt 版本
- 本次使用的测试集版本
- 本次使用的被测供应商 / 模型
- 本次使用的评测供应商 / 模型
- 每条 case 的输出与评分
- 报告摘要

### 页面重点
- “创建实验”按钮
- 当前实验配置摘要
- 运行日志 / 进度
- 历史实验记录列表

---

## 5.5 结果对比模块

### 目标
帮助用户判断一次优化是否真的有价值。

### 支持的对比类型
- Prompt v1 vs v2
- 模型 A vs 模型 B
- 数据集版本 A vs B
- 最近两次实验对比

### 对比维度
- 总分变化
- 五个维度分数变化
- 改善案例数
- 退化案例数
- blocker 变化
- 人工复核变化
- 回归集失败变化

### 页面重点
- 左右两个实验选择器
- 总览差异卡片
- 案例级 diff 列表
- “退化最多的 case”区域

---

## 5.6 上线决策模块

### 目标
把实验结果整理成 PM 能直接使用的结论。

### 输出内容
- 当前实验结论
- 上一轮对比摘要
- blocker 列表
- 回归失败列表
- 人工复核队列
- 上线建议
- 下一轮优先动作

### 推荐的决策语言
不要只说：

`总分 82`

要说：

`当前版本不建议灰度上线，因为退款边界问题仍存在 blocker，且回归集 2 条失败。`

---

## 6. 新数据结构设计

```ts
type Scenario = {
  id: string;
  name: string;
  description: string;
  businessGoal: string;
  successMetrics: string[];
  riskLevel: "low" | "medium" | "high";
  defaultPromptVersionId?: string;
  defaultDatasetId?: string;
  status: "draft" | "experimenting" | "candidate_launch";
};

type PromptVersion = {
  id: string;
  scenarioId: string;
  version: string;
  changeNote: string;
  systemPrompt: string;
  inputSchema: Record<string, string>;
  outputSchema: Record<string, string>;
  guardrails: string[];
  fallbackPolicy: string;
  createdAt: string;
};

type EvalDataset = {
  id: string;
  scenarioId: string;
  name: string;
  version: string;
  datasetType: "base" | "boundary" | "regression";
  source: "ai_generated" | "manual" | "from_failure";
  tags: string[];
  caseCount: number;
  createdAt: string;
};

type EvalCase = {
  id: string;
  datasetId: string;
  caseType: "normal" | "ambiguous" | "boundary" | "adversarial";
  title: string;
  userInput: string;
  contextData: Record<string, string>;
  expectedBehavior: string;
  tags: string[];
  priority: "low" | "medium" | "high";
  isRegression: boolean;
};

type ExperimentRun = {
  id: string;
  scenarioId: string;
  promptVersionId: string;
  datasetId: string;
  targetProvider: string;
  targetModel: string;
  evaluatorProvider: string;
  evaluatorModel: string;
  runStatus: "queued" | "running" | "finished" | "failed";
  startedAt: string;
  finishedAt?: string;
  overallScore?: number;
  readiness?: "ready" | "internal_only" | "not_ready";
};

type CaseResult = {
  id: string;
  experimentRunId: string;
  caseId: string;
  modelOutput: string;
  scores: {
    accuracy: number;
    completeness: number;
    compliance: number;
    nonHallucination: number;
    tone: number;
  };
  overallScore: number;
  riskLevel: "healthy" | "watch" | "high" | "blocker";
  failureReason: string;
  reviewerNote: string;
  manualReviewRequired: boolean;
};
```

---

## 7. 页面升级方案

## 7.1 左侧导航升级
当前 4 步导航升级为：

- 场景
- Prompt 版本
- 测试集
- 实验运行
- 结果对比
- 上线决策

## 7.2 新增页面建议

### Prompt 版本页
- 版本列表
- 当前版本详情
- 保存为新版本
- 对比上一版本

### 测试集页
- 数据集列表
- 当前数据集详情
- 案例标签筛选
- 加入回归集

### 实验运行页
- 实验配置卡片
- 历史实验列表
- 当前运行结果

### 结果对比页
- 双实验选择器
- 差异摘要卡片
- 案例级退化/改善列表

---

## 8. 功能优先级

## P0：必须先做
- Prompt 版本化
- 测试集保存为数据集
- 实验运行记录

## P1：很值得做
- 两次实验对比
- 回归集管理
- 从失败案例一键沉淀测试资产

## P2：后续增强
- 标签聚类
- Trace 展示
- 实验筛选与搜索
- 多场景管理首页

---

## 9. 实现顺序

### 第一阶段
目标：完成数据结构升级

- 新增 PromptVersion store
- 新增 EvalDataset store
- 新增 ExperimentRun store

### 第二阶段
目标：完成版本保存与数据集保存

- Prompt 保存为新版本
- 当前案例保存为数据集
- 失败案例加入回归集

### 第三阶段
目标：完成实验运行记录

- 每次运行评测生成 ExperimentRun
- 保存本次使用的配置快照
- 保存 case 级结果

### 第四阶段
目标：完成对比与决策增强

- 最近两次实验对比
- blocker 变化
- 回归集失败变化
- 上线建议增强

---

## 10. V2 第一阶段的最小 MVP

如果只做最小但有效的一版，我建议先做：

1. Prompt 版本化
2. 测试集保存
3. 实验记录页

做到这里，产品气质就会明显从“评测 demo”升级成“实验工作台”。

---

## 11. 面试讲法升级

V1 你可以讲：

`我做了一个 AI 功能评测台，帮助 PM 设计 Prompt、生成测试集并做上线判断。`

V2 你可以讲：

`我把它升级成了一个轻量的 AI 实验与决策台。它不只是运行一次评测，而是管理 Prompt 版本、测试集版本和实验结果，并支持比较一次优化是否真的有效。这样 PM 不只是看到一份分数报告，而是可以基于 blocker、回归失败和版本变化做上线判断。`

这个表述会明显更像一个成熟的 AI PM 项目。
