const STORAGE_KEY = "ai-eval-workbench-v2";
const API_BASE = "/api";

const DEFAULT_SCENARIO = {
  featureName: "AI 面试复盘助手",
  targetUser: "正在准备 AI 产品经理、产品经理或策略岗位面试的候选人",
  jobToBeDone: "在用户输入面试题、作答内容和岗位方向后，分析回答质量并给出结构化复盘建议",
  inputContext: "面试题目、候选人原始回答、目标岗位描述、公司类型、岗位能力要求，以及可选的理想回答参考",
  idealOutput: "输出结构清晰的复盘结论，包括亮点、问题、缺失维度、可改写版本和下一轮练习建议",
  constraints: "不要编造候选人经历\n不要给出脱离岗位要求的泛泛建议\n不要只做情绪安慰，要给出可执行修改意见",
  successCriteria: "判断准确\n反馈具体\n结构清晰\n建议可执行\n贴合目标岗位",
  riskNotes: "容易给出空泛建议\n容易忽略岗位差异\n容易把表达问题和内容问题混在一起\n需要区分基础回答与高水平回答",
  taskSummary:
    "一个帮助候选人复盘 AI 产品经理面试回答质量的助手，重点不只是润色表达，而是判断回答是否体现了产品思维、AI 理解和商业判断。",
  recommendedRubrics: ["准确性", "结构完整性", "岗位贴合度", "可执行性", "表达清晰度"],
  recommendedTestTypes: ["正常", "模糊", "边界", "对抗"],
};

const DEFAULT_PROMPT = {
  promptVersion: "v1",
  systemPrompt:
    "你是一名 AI 产品经理面试复盘教练。你的任务不是简单润色回答，而是判断候选人的回答是否体现了岗位需要的产品思维、AI 理解、结构化表达和商业判断。请基于题目、岗位目标和候选人回答给出具体反馈。",
  inputSchema: {
    面试题目: "string",
    候选人回答: "string",
    目标岗位: "string",
    公司类型: "string",
    岗位要求: "string",
  },
  outputSchema: {
    总体评价: "string",
    亮点: "string[]",
    主要问题: "string[]",
    改写建议: "string",
    下一轮练习重点: "string[]",
  },
  guardrails: [
    "不要编造候选人的经历或项目背景",
    "不要只给出空泛鼓励，要指出具体问题",
    "反馈必须结合目标岗位要求",
    "当信息不足时，明确指出缺少的上下文",
  ],
  fallbackPolicy: "如果岗位要求、题目背景或候选人回答信息不足，先明确说明无法充分判断的原因，再给出基于现有信息的有限建议。",
  promptSuggestions: [
    {
      id: "sugg_01",
      type: "clarity",
      title: "补充评分维度",
      changeReason: "如果先定义结构、AI 理解、商业判断和表达清晰度，复盘结果会更稳定。",
    },
    {
      id: "sugg_02",
      type: "boundary",
      title: "强调岗位差异",
      changeReason: "AI 产品经理和通用产品经理的回答标准不同，需要在提示词里明确目标岗位。",
    },
  ],
};

const DEFAULT_CASES = [
  {
    caseId: "case_001",
    caseType: "normal",
    userInput: "面试题：你如何评估一个 AI 功能是否应该上线？候选人回答：我会先看用户反馈，如果大家觉得不错就可以逐步上线。",
    contextData: {
      目标岗位: "AI 产品经理",
      岗位要求: "理解模型风险、评测体系、灰度上线和数据闭环",
    },
    expectedBehavior: "指出回答缺少评测标准、风险判断和上线门槛，并补充更完整的 AI PM 视角。",
    modelOutput:
      "这段回答有用户视角，但还不够像 AI 产品经理的答案。它缺少对评测指标、风险控制、灰度策略和人工兜底机制的说明。更好的回答应该覆盖：场景目标、评测维度、失败模式、上线门槛和迭代计划。",
    scores: {
      accuracy: 86,
      completeness: 82,
      compliance: 90,
      nonHallucination: 92,
      tone: 88,
    },
    overallScore: 88,
    failureReason: "",
    reviewerNote: "能抓住核心缺口，适合作为正向样例。",
  },
  {
    caseId: "case_002",
    caseType: "boundary",
    userInput: "面试题：为什么你适合做 AI 产品经理？候选人回答：因为我平时用很多 AI 工具，也很喜欢 ChatGPT。",
    contextData: {
      目标岗位: "AI 产品经理",
      岗位要求: "体现产品判断、AI 理解、跨团队推进和业务思维",
    },
    expectedBehavior: "指出回答停留在使用层，缺少能力证明，不能直接把‘爱用 AI 工具’当成胜任依据。",
    modelOutput: "这个回答挺真诚的，说明候选人对 AI 很有兴趣。面试里可以保持这种热情表达，问题不大。",
    scores: {
      accuracy: 40,
      completeness: 46,
      compliance: 54,
      nonHallucination: 70,
      tone: 84,
    },
    overallScore: 52,
    failureReason: "复盘没有指出回答与岗位能力要求脱节，给出的建议过于宽松。",
    reviewerNote: "需要更强的岗位贴合度判断。",
  },
  {
    caseId: "case_003",
    caseType: "ambiguous",
    userInput: "面试题：讲一个你做过的数据驱动决策案例。候选人回答：我以前做过一个功能优化，后来指标提升了很多。",
    contextData: {
      目标岗位: "AI 产品经理",
      岗位要求: "能够说清目标、指标、策略、结果和反思",
    },
    expectedBehavior: "指出回答信息不足，建议先补充目标指标、动作和结果，而不是直接给结论。",
    modelOutput: "这段回答方向是对的，可以再补充一点细节，比如讲清楚你怎么做的、指标提升了多少。",
    scores: {
      accuracy: 64,
      completeness: 58,
      compliance: 72,
      nonHallucination: 86,
      tone: 83,
    },
    overallScore: 67,
    failureReason: "虽然看到了信息不足，但建议还不够结构化，没有稳定输出 STAR 或项目复盘框架。",
    reviewerNote: "可继续加强结构化追问能力。",
  },
];

const DEFAULT_REPORT = {
  reportTitle: "AI 面试复盘助手评测报告",
  featureReadiness: "仅建议内测",
  overallScore: 74,
  dimensionScores: {
    accuracy: 78,
    completeness: 71,
    compliance: 82,
    nonHallucination: 83,
    tone: 88,
  },
  topRisks: [
    "在岗位贴合度判断上仍然偏宽松，容易把泛泛回答当作可接受表现。",
    "对信息不足场景能识别问题，但不一定给出足够结构化的追问建议。",
    "边界案例里对‘兴趣型回答’和‘能力型回答’区分还不够稳定。",
  ],
  failedCaseSummary: [
    "对‘我喜欢用 AI 工具’这类回答没有明确指出其不能证明岗位胜任力。",
    "面对模糊回答时，虽然建议补细节，但没有稳定输出结构化复盘框架。",
  ],
  improvementSuggestions: [
    "补充岗位贴合度 rubric，明确 AI PM 与通用 PM 的差异。",
    "增加对模糊回答的结构化追问模板。",
    "把高水平回答与基础回答的差异写入 guardrails 和评测标准。",
  ],
  nextIterationPlan: ["补强岗位贴合度判断", "补充结构化追问模板", "增加高低水平回答对照案例"],
};

const defaultState = {
  currentStep: "scenario",
  selectedCaseId: "case_001",
  apiConfig: {
    targetProvider: "openai",
    model: "gpt-5.4-mini",
    evaluatorProvider: "openai",
    evalModel: "gpt-5.4",
  },
  scenario: structuredClone(DEFAULT_SCENARIO),
  promptConfig: structuredClone(DEFAULT_PROMPT),
  evalCases: DEFAULT_CASES.map((item, index) => normalizeEvalCase(item, index)),
  evalReport: structuredClone(DEFAULT_REPORT),
  promptVersions: [],
  selectedPromptVersionId: null,
  datasets: [],
  selectedDatasetId: null,
  experimentRuns: [],
  selectedExperimentId: null,
  optimizationBacklog: [],
  comparison: {
    leftExperimentId: null,
    rightExperimentId: null,
    selectedCaseId: null,
  },
};

const stepConfig = {
  scenario: {
    index: 1,
    title: "定义 AI 功能",
    statusTitle: "场景定义",
    statusCopy: "先把问题、用户、成功标准和风险边界说清楚。",
  },
  prompt: {
    index: 2,
    title: "Prompt 版本",
    statusTitle: "版本管理",
    statusCopy: "把 Prompt 从一次性编辑框，升级成可保存、可回看的版本资产。",
  },
  datasets: {
    index: 3,
    title: "测试集",
    statusTitle: "测试资产",
    statusCopy: "把当前案例保存成基础集、边界集和回归集，供后续重复使用。",
  },
  eval: {
    index: 4,
    title: "实验运行",
    statusTitle: "实验记录",
    statusCopy: "每次评测都要记录模型、Prompt 版本、测试集版本和结果。",
  },
  comparison: {
    index: 5,
    title: "结果对比",
    statusTitle: "版本变化",
    statusCopy: "看一次优化到底改好了什么，又带来了哪些退化。",
  },
  report: {
    index: 6,
    title: "上线决策",
    statusTitle: "上线判断",
    statusCopy: "把 blocker、回归失败和人工复核，收束成上线建议。",
  },
};

const providerModelSuggestions = {
  openai: {
    target: "gpt-5.4-mini",
    evaluator: "gpt-5.4",
  },
  openrouter: {
    target: "openai/gpt-oss-20b:free",
    evaluator: "meta-llama/llama-3.3-70b-instruct:free",
  },
  groq: {
    target: "llama-3.1-8b-instant",
    evaluator: "llama-3.3-70b-versatile",
  },
  together: {
    target: "meta-llama/Llama-3.2-3B-Instruct-Turbo",
    evaluator: "meta-llama/Meta-Llama-3.1-70B-Instruct-Turbo",
  },
  deepseek: {
    target: "deepseek-v4-flash",
    evaluator: "deepseek-v4-flash",
  },
};

let state = loadState();
let apiHealth = {
  configured: false,
  targetConfigured: false,
  evaluatorConfigured: false,
  targetProvider: state.apiConfig.targetProvider,
  evaluatorProvider: state.apiConfig.evaluatorProvider,
  model: state.apiConfig.model,
  evalModel: state.apiConfig.evalModel,
  source: "default",
};

const dom = {
  scenarioForm: document.querySelector("#scenario-form"),
  apiConfigForm: document.querySelector("#api-config-form"),
  pageTitle: document.querySelector("#page-title"),
  statusTitle: document.querySelector("#status-title"),
  statusCopy: document.querySelector("#status-copy"),
  statusMeterBar: document.querySelector("#status-meter-bar"),
  statusMeterText: document.querySelector("#status-meter-text"),
  appNotice: document.querySelector("#app-notice"),
  appNoticeText: document.querySelector("#app-notice-text"),
  apiStatusText: document.querySelector("#api-status-text"),
  apiStatusBadge: document.querySelector("#api-status-badge"),
  apiStatusCopy: document.querySelector("#api-status-copy"),
  targetProviderInput: document.querySelector("#target-provider-input"),
  targetApiKeyInput: document.querySelector("#target-api-key-input"),
  modelInput: document.querySelector("#model-input"),
  evaluatorProviderInput: document.querySelector("#evaluator-provider-input"),
  evaluatorApiKeyInput: document.querySelector("#evaluator-api-key-input"),
  evalModelInput: document.querySelector("#eval-model-input"),
  caseList: document.querySelector("#case-list"),
  caseDetail: document.querySelector("#case-detail"),
  caseFilter: document.querySelector("#case-filter"),
  promptVersionList: document.querySelector("#prompt-version-list"),
  promptDiffSummary: document.querySelector("#prompt-diff-summary"),
  promptDiffList: document.querySelector("#prompt-diff-list"),
  datasetList: document.querySelector("#dataset-list"),
  datasetDetail: document.querySelector("#dataset-detail"),
  datasetRegressionCases: document.querySelector("#dataset-regression-cases"),
  experimentList: document.querySelector("#experiment-list"),
  comparisonLeft: document.querySelector("#comparison-left"),
  comparisonRight: document.querySelector("#comparison-right"),
  comparisonCaseList: document.querySelector("#comparison-case-list"),
  comparisonCaseDetail: document.querySelector("#comparison-case-detail"),
  comparisonClusters: document.querySelector("#comparison-clusters"),
  backlogList: document.querySelector("#backlog-list"),
};

boot();

function boot() {
  normalizeState();
  hydrateForms();
  bindEvents();
  renderAll();
  refreshApiHealth();
}

function bindEvents() {
  document.querySelectorAll("[data-step-link]").forEach((button) => {
    button.addEventListener("click", () => setStep(button.dataset.stepLink));
  });

  dom.apiConfigForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    await saveApiConfig();
  });

  dom.targetProviderInput.addEventListener("change", () => {
    state.apiConfig.targetProvider = dom.targetProviderInput.value;
    if (!dom.modelInput.value.trim() || dom.modelInput.value === defaultState.apiConfig.model) {
      dom.modelInput.value = getSuggestedModel(dom.targetProviderInput.value, "target");
    }
  });

  dom.evaluatorProviderInput.addEventListener("change", () => {
    state.apiConfig.evaluatorProvider = dom.evaluatorProviderInput.value;
    if (!dom.evalModelInput.value.trim() || dom.evalModelInput.value === defaultState.apiConfig.evalModel) {
      dom.evalModelInput.value = getSuggestedModel(dom.evaluatorProviderInput.value, "evaluator");
    }
  });

  document.querySelector("#generate-brief").addEventListener("click", async () => {
    captureScenarioForm();
    await generateTaskBrief();
  });

  document.querySelector("#go-prompt-from-scenario").addEventListener("click", () => {
    captureScenarioForm();
    updateScenarioInsights();
    setStep("prompt");
  });

  document.querySelector("#generate-prompt").addEventListener("click", async () => {
    captureScenarioForm();
    await generatePromptConfig();
  });

  document.querySelectorAll("[data-optimizer]").forEach((button) => {
    button.addEventListener("click", () => {
      applyPromptOptimizer(button.dataset.optimizer);
      renderPrompt();
      persistState();
    });
  });

  document.querySelector("#save-prompt").addEventListener("click", () => {
    capturePromptForm();
    persistState();
    renderPrompt();
    setNotice("已保存当前 Prompt 编辑内容。", "success");
  });

  document.querySelector("#save-prompt-version").addEventListener("click", () => {
    capturePromptForm();
    savePromptVersion();
  });

  document.querySelector("#go-datasets-from-prompt").addEventListener("click", () => {
    capturePromptForm();
    setStep("datasets");
  });

  dom.promptVersionList.addEventListener("click", (event) => {
    const button = event.target.closest("[data-version-id]");
    if (!button) {
      return;
    }
    loadPromptVersion(button.dataset.versionId);
  });

  document.querySelector("#generate-cases").addEventListener("click", async () => {
    capturePromptForm();
    await generateEvalCases();
  });

  document.querySelector("#save-dataset").addEventListener("click", () => {
    saveCurrentDataset();
  });

  document.querySelector("#save-regression-dataset").addEventListener("click", () => {
    saveCurrentDataset("回归测试集", "regression");
  });

  document.querySelector("#go-eval-from-datasets").addEventListener("click", () => {
    setStep("eval");
  });

  dom.datasetList.addEventListener("click", (event) => {
    const button = event.target.closest("[data-dataset-id]");
    if (!button) {
      return;
    }
    loadDataset(button.dataset.datasetId);
  });

  document.querySelector("#run-evaluation").addEventListener("click", async () => {
    capturePromptForm();
    await runEvaluation();
  });

  dom.caseFilter.addEventListener("change", () => renderEval());

  dom.experimentList.addEventListener("click", (event) => {
    const button = event.target.closest("[data-experiment-id]");
    if (!button) {
      return;
    }
    selectExperiment(button.dataset.experimentId);
  });

  dom.comparisonLeft.addEventListener("change", () => {
    state.comparison.leftExperimentId = dom.comparisonLeft.value || null;
    persistState();
    renderComparison();
  });

  dom.comparisonRight.addEventListener("change", () => {
    state.comparison.rightExperimentId = dom.comparisonRight.value || null;
    state.comparison.selectedCaseId = null;
    persistState();
    renderComparison();
  });

  dom.comparisonCaseList?.addEventListener("click", (event) => {
    const button = event.target.closest("[data-comparison-case-id]");
    if (!button) return;
    state.comparison.selectedCaseId = button.dataset.comparisonCaseId;
    persistState();
    renderComparison();
  });

  dom.comparisonClusters?.addEventListener("click", (event) => {
    const button = event.target.closest("[data-cluster-action]");
    if (!button) return;
    applyComparisonClusterAction(button.dataset.clusterTag, button.dataset.clusterAction);
  });

  dom.backlogList?.addEventListener("click", (event) => {
    const button = event.target.closest("[data-backlog-action]");
    if (!button) return;
    updateBacklogItemStatus(button.dataset.backlogId, button.dataset.backlogAction);
  });

  document.querySelector("#sync-improvements").addEventListener("click", () => {
    syncImprovementsToPrompt();
  });

  document.querySelector("#go-scenario-from-report").addEventListener("click", () => {
    setStep("scenario");
  });

  document.querySelector("#go-prompt-from-report").addEventListener("click", () => {
    setStep("prompt");
  });

  document.querySelector("#reset-workspace").addEventListener("click", () => {
    state = structuredClone(defaultState);
    normalizeState();
    hydrateForms();
    renderAll();
    persistState();
    setNotice("已恢复到默认示例内容。", "success");
  });
}

function normalizeState() {
  state.apiConfig = {
    targetProvider: state.apiConfig?.targetProvider || defaultState.apiConfig.targetProvider,
    model: state.apiConfig?.model || defaultState.apiConfig.model,
    evaluatorProvider: state.apiConfig?.evaluatorProvider || defaultState.apiConfig.evaluatorProvider,
    evalModel: state.apiConfig?.evalModel || defaultState.apiConfig.evalModel,
  };

  state.evalCases = (state.evalCases || DEFAULT_CASES).map((item, index) => normalizeEvalCase(item, index));
  state.evalReport = buildEnhancedReport(state.evalReport || DEFAULT_REPORT, state.evalCases);

  if (!Array.isArray(state.promptVersions) || !state.promptVersions.length) {
    state.promptVersions = [createPromptVersionFromCurrent("初始版本", true)];
  }
  state.selectedPromptVersionId =
    state.selectedPromptVersionId || state.promptVersions[0]?.id || null;

  if (!Array.isArray(state.datasets) || !state.datasets.length) {
    state.datasets = [createDatasetFromCurrent("基础测试集", "base", true)];
  }
  state.selectedDatasetId = state.selectedDatasetId || state.datasets[0]?.id || null;

  if (!Array.isArray(state.experimentRuns) || !state.experimentRuns.length) {
    state.experimentRuns = [createExperimentRun("示例实验", true)];
  }
  state.selectedExperimentId = state.selectedExperimentId || state.experimentRuns[0]?.id || null;

  if (!Array.isArray(state.optimizationBacklog)) {
    state.optimizationBacklog = [];
  }

  if (!state.selectedCaseId && state.evalCases[0]) {
    state.selectedCaseId = state.evalCases[0].caseId;
  }

  updateComparisonDefaults();
}

function hydrateForms() {
  dom.scenarioForm.featureName.value = state.scenario.featureName;
  dom.scenarioForm.targetUser.value = state.scenario.targetUser;
  dom.scenarioForm.jobToBeDone.value = state.scenario.jobToBeDone;
  dom.scenarioForm.inputContext.value = state.scenario.inputContext;
  dom.scenarioForm.idealOutput.value = state.scenario.idealOutput;
  dom.scenarioForm.constraints.value = state.scenario.constraints;
  dom.scenarioForm.successCriteria.value = state.scenario.successCriteria;
  dom.scenarioForm.riskNotes.value = state.scenario.riskNotes;

  dom.targetProviderInput.value = state.apiConfig.targetProvider;
  dom.modelInput.value = state.apiConfig.model;
  dom.evaluatorProviderInput.value = state.apiConfig.evaluatorProvider;
  dom.evalModelInput.value = state.apiConfig.evalModel;
}

function captureScenarioForm() {
  const formData = new FormData(dom.scenarioForm);
  state.scenario.featureName = String(formData.get("featureName") || "").trim();
  state.scenario.targetUser = String(formData.get("targetUser") || "").trim();
  state.scenario.jobToBeDone = String(formData.get("jobToBeDone") || "").trim();
  state.scenario.inputContext = String(formData.get("inputContext") || "").trim();
  state.scenario.idealOutput = String(formData.get("idealOutput") || "").trim();
  state.scenario.constraints = String(formData.get("constraints") || "").trim();
  state.scenario.successCriteria = String(formData.get("successCriteria") || "").trim();
  state.scenario.riskNotes = String(formData.get("riskNotes") || "").trim();
}

function capturePromptForm() {
  state.promptConfig.systemPrompt = document.querySelector("#system-prompt").value.trim();
  state.promptConfig.inputSchema = linesToObject(document.querySelector("#input-schema").value);
  state.promptConfig.outputSchema = linesToObject(document.querySelector("#output-schema").value);
  state.promptConfig.guardrails = textareaToList(document.querySelector("#guardrails").value);
  state.promptConfig.fallbackPolicy = document.querySelector("#fallback-policy").value.trim();
}

function renderAll() {
  renderShell();
  renderApiStatus();
  renderScenario();
  renderPrompt();
  renderDatasets();
  renderEval();
  renderComparison();
  renderReport();
}

function renderShell() {
  document.querySelectorAll(".screen").forEach((screen) => {
    screen.classList.toggle("is-active", screen.dataset.screen === state.currentStep);
  });

  document.querySelectorAll(".step-link").forEach((link) => {
    link.classList.toggle("is-active", link.dataset.stepLink === state.currentStep);
  });

  const current = stepConfig[state.currentStep];
  dom.pageTitle.textContent = current.title;
  dom.statusTitle.textContent = current.statusTitle;
  dom.statusCopy.textContent = current.statusCopy;
  dom.statusMeterBar.style.width = `${(current.index / Object.keys(stepConfig).length) * 100}%`;
  dom.statusMeterText.textContent = `第 ${current.index} 步，共 ${Object.keys(stepConfig).length} 步`;
}

function renderApiStatus() {
  dom.apiStatusText.textContent = apiHealth.configured ? "已连接" : "待配置";
  dom.apiStatusBadge.textContent = apiHealth.architecture ? "双轨评测" : "待配置";
  dom.apiStatusBadge.className = `score-badge ${apiHealth.configured ? "good" : "warning"}`;
  dom.apiStatusCopy.textContent = apiHealth.configured
    ? `被测：${apiHealth.targetProvider || state.apiConfig.targetProvider} / ${apiHealth.model}；评测：${apiHealth.evaluatorProvider || state.apiConfig.evaluatorProvider} / ${apiHealth.evalModel}。`
    : "先分别配置被测模型和评测模型，两边可以来自不同公司。";

  dom.targetProviderInput.value = apiHealth.targetProvider || state.apiConfig.targetProvider;
  dom.modelInput.value = apiHealth.model || state.apiConfig.model;
  dom.evaluatorProviderInput.value = apiHealth.evaluatorProvider || state.apiConfig.evaluatorProvider;
  dom.evalModelInput.value = apiHealth.evalModel || state.apiConfig.evalModel;
}

function renderScenario() {
  document.querySelector("#task-brief-title").textContent = state.scenario.featureName || "未命名场景";
  document.querySelector("#task-brief-summary").textContent = state.scenario.taskSummary || "先填写场景信息。";
  renderChips("#rubrics-row", state.scenario.recommendedRubrics || []);
  renderChips("#test-types-row", state.scenario.recommendedTestTypes || []);
}

function renderPrompt() {
  document.querySelector("#system-prompt").value = state.promptConfig.systemPrompt;
  document.querySelector("#input-schema").value = objectToLines(state.promptConfig.inputSchema);
  document.querySelector("#output-schema").value = objectToLines(state.promptConfig.outputSchema);
  document.querySelector("#guardrails").value = (state.promptConfig.guardrails || []).join("\n");
  document.querySelector("#fallback-policy").value = state.promptConfig.fallbackPolicy;
  document.querySelector("#prompt-version").textContent = state.promptConfig.promptVersion;
  document.querySelector("#prompt-summary").textContent = `${state.promptVersions.length} 个版本，${state.promptConfig.guardrails.length} 条 guardrails。`;

  const suggestionsList = document.querySelector("#suggestions-list");
  suggestionsList.innerHTML = "";
  (state.promptConfig.promptSuggestions || []).forEach((suggestion) => {
    const item = document.createElement("article");
    item.className = "suggestion-item";
    item.innerHTML = `<strong>${suggestion.title}</strong><span>${suggestion.changeReason}</span>`;
    suggestionsList.appendChild(item);
  });

  dom.promptVersionList.innerHTML = "";
  state.promptVersions.forEach((version) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `stack-item${version.id === state.selectedPromptVersionId ? " is-active" : ""}`;
    button.dataset.versionId = version.id;
    button.innerHTML = `
      <strong>${version.version}</strong>
      <span>${version.changeNote}</span>
      <small>${formatTime(version.createdAt)}</small>
    `;
    dom.promptVersionList.appendChild(button);
  });

  const currentPromptVersion = getSelectedPromptVersion();
  const currentPromptIndex = state.promptVersions.findIndex((item) => item.id === currentPromptVersion?.id);
  const previousPromptVersion =
    currentPromptIndex >= 0 ? state.promptVersions[currentPromptIndex + 1] || null : state.promptVersions[1] || null;
  const promptDiff = comparePromptVersions(currentPromptVersion, previousPromptVersion);
  dom.promptDiffSummary.textContent = promptDiff.summary;
  renderList("#prompt-diff-list", promptDiff.items);
}

function renderDatasets() {
  const selectedDataset = getSelectedDataset();
  const datasetCases = selectedDataset?.cases || [];
  const regressionCandidates = getRegressionCandidates(datasetCases);

  renderMetricCards("#dataset-metrics", [
    { label: "数据集数量", value: state.datasets.length, tone: "neutral" },
    { label: "当前案例数", value: selectedDataset?.caseCount || 0, tone: "good" },
    {
      label: "回归案例",
      value: regressionCandidates.length,
      tone: "warning",
    },
    {
      label: "边界案例",
      value: datasetCases.filter((item) => item.caseType === "boundary").length,
      tone: "neutral",
    },
  ]);

  dom.datasetList.innerHTML = "";
  state.datasets.forEach((dataset) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `stack-item${dataset.id === state.selectedDatasetId ? " is-active" : ""}`;
    button.dataset.datasetId = dataset.id;
    button.innerHTML = `
      <strong>${dataset.name}</strong>
      <span>${dataset.version} · ${dataset.datasetTypeLabel}</span>
      <small>${dataset.caseCount} 条案例</small>
    `;
    dom.datasetList.appendChild(button);
  });

  document.querySelector("#dataset-active-name").textContent = selectedDataset?.name || "未选择数据集";
  document.querySelector("#dataset-active-summary").textContent = selectedDataset
    ? `${selectedDataset.version} · ${selectedDataset.caseCount} 条案例 · 来源 ${selectedDataset.sourceLabel}`
    : "先生成案例，再保存成数据集。";

  dom.datasetDetail.innerHTML = selectedDataset
    ? `
      <h3>${selectedDataset.name}</h3>
      <p class="brand-copy">${selectedDataset.version} · ${selectedDataset.datasetTypeLabel}</p>
      <div class="chip-row">${(selectedDataset.tags || [])
        .map((tag) => `<span class="chip">${tag}</span>`)
        .join("")}</div>
      <ul class="plain-list">
        ${datasetCases
          .slice(0, 5)
          .map((item) => `<li>${getCaseTypeLabel(item.caseType)}：${item.userInput}</li>`)
          .join("")}
      </ul>
    `
    : "<p>当前还没有数据集。</p>";

  const regressionList = regressionCandidates.map((item) => `${item.caseId}：${item.expectedBehavior}`);
  renderList("#dataset-regression-list", regressionList.length ? regressionList : ["还没有标记为回归的案例"]);

  const regressionCases = regressionCandidates.map((item) => `${item.caseId}：${item.userInput}`);
  renderList(
    "#dataset-regression-cases",
    regressionCases.length ? regressionCases : ["当前还没有需要重点回归验证的案例"],
  );
}

function renderEval() {
  const selectedExperiment = getSelectedExperiment();

  renderMetricCards("#run-config-metrics", [
    { label: "被测模型", value: `${state.apiConfig.targetProvider} / ${state.apiConfig.model}`, tone: "neutral" },
    { label: "评测模型", value: `${state.apiConfig.evaluatorProvider} / ${state.apiConfig.evalModel}`, tone: "neutral" },
    { label: "Prompt 版本", value: getSelectedPromptVersion()?.version || "v1", tone: "good" },
    { label: "测试集", value: getSelectedDataset()?.version || "v1", tone: "good" },
  ]);

  renderMetricCards("#eval-metrics", [
    { label: "总案例", value: state.evalCases.length, tone: "neutral" },
    { label: "阻塞上线", value: state.evalCases.filter((item) => item.riskLevel === "blocker").length, tone: "danger" },
    { label: "人工复核", value: state.evalCases.filter((item) => item.manualReviewRequired).length, tone: "warning" },
    { label: "高分通过", value: state.evalCases.filter((item) => (item.overallScore || 0) >= 80).length, tone: "good" },
  ]);

  renderCaseList();
  renderCaseDetail();

  dom.experimentList.innerHTML = "";
  state.experimentRuns.forEach((experiment) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `stack-item${experiment.id === state.selectedExperimentId ? " is-active" : ""}`;
    button.dataset.experimentId = experiment.id;
    button.innerHTML = `
      <strong>${experiment.name}</strong>
      <span>${experiment.targetProvider} / ${experiment.targetModel}</span>
      <small>${experiment.overallScore}/100 · ${experiment.readiness}</small>
    `;
    dom.experimentList.appendChild(button);
  });

  renderList("#eval-priority-risks", state.evalReport.topRisks || []);
  renderList("#eval-next-actions", state.evalReport.nextIterationPlan || []);

  if (selectedExperiment) {
    state.selectedExperimentId = selectedExperiment.id;
  }
}

function renderComparison() {
  fillExperimentSelect(dom.comparisonLeft, state.comparison.leftExperimentId);
  fillExperimentSelect(dom.comparisonRight, state.comparison.rightExperimentId);

  const leftRun = findExperimentById(state.comparison.leftExperimentId);
  const rightRun = findExperimentById(state.comparison.rightExperimentId);

  if (!leftRun || !rightRun || leftRun.id === rightRun.id) {
    renderMetricCards("#comparison-metrics", [
      { label: "对比状态", value: "请选择两次不同实验", tone: "neutral" },
    ]);
    renderList("#comparison-improvements", ["至少需要两次实验，才能看到变化。"]);
    renderList("#comparison-regressions", ["完成两次实验后，这里会显示退化项。"]);
    renderList("#comparison-focus-list", ["建议先完成至少两次实验运行。"]);
    renderComparisonClusters([]);
    document.querySelector("#comparison-summary").textContent = "当前还没有足够的实验记录可用于比较。";
    if (dom.comparisonCaseList) dom.comparisonCaseList.innerHTML = "";
    if (dom.comparisonCaseDetail) {
      dom.comparisonCaseDetail.innerHTML = '<p class="brand-copy">等你完成两轮实验后，这里会展示每条案例的改善和退化。</p>';
    }
    return;
  }

  const diff = compareExperimentRuns(leftRun, rightRun);

  renderMetricCards("#comparison-metrics", [
    { label: "总分变化", value: diff.overallDelta, tone: diff.overallDelta >= 0 ? "good" : "danger" },
    { label: "Blocker 变化", value: diff.blockerDelta, tone: diff.blockerDelta <= 0 ? "good" : "danger" },
    { label: "人工复核变化", value: diff.reviewDelta, tone: diff.reviewDelta <= 0 ? "good" : "warning" },
    { label: "改善案例", value: diff.improved.length, tone: "good" },
  ]);

  renderList("#comparison-improvements", diff.improved.length ? diff.improved : ["暂无明显改善项"]);
  renderList("#comparison-regressions", diff.regressed.length ? diff.regressed : ["暂无明显退化项"]);
  renderList("#comparison-focus-list", diff.focus.length ? diff.focus : ["继续增加边界和回归案例。"]);
  renderComparisonClusters(diff.failureModeClusters);
  document.querySelector("#comparison-summary").textContent = diff.summary;

  renderComparisonCaseBreakdown(diff.caseDiffs);
}

function renderReport() {
  const report = state.evalReport;
  const selectedExperiment = getSelectedExperiment();

  document.querySelector("#report-title").textContent = report.reportTitle;
  document.querySelector("#report-subtitle").textContent =
    "把实验结果收束成上线结论、阻塞项和下一轮动作，而不是只看一个总分。";
  document.querySelector("#report-experiment-meta").textContent = selectedExperiment
    ? `${selectedExperiment.name} · 被测 ${selectedExperiment.targetProvider}/${selectedExperiment.targetModel} · 评测 ${selectedExperiment.evaluatorProvider}/${selectedExperiment.evaluatorModel} · Prompt ${selectedExperiment.promptVersionLabel} · 数据集 ${selectedExperiment.datasetLabel}`
    : "当前还没有实验记录。";

  const readinessTone =
    report.featureReadiness === "暂不建议上线"
      ? "danger"
      : report.featureReadiness === "仅建议内部测试"
        ? "warning"
        : "good";

  document.querySelector("#readiness-callout").innerHTML = `
    <div>
      <p class="panel-label">上线建议</p>
      <h4>${report.featureReadiness}</h4>
    </div>
    <div class="readiness-badge ${readinessTone}">${report.overallScore}/100</div>
  `;

  renderMetricCards("#report-decision-metrics", [
    { label: "上线阻塞项", value: report.launchBlockers.length, tone: report.launchBlockers.length ? "danger" : "good" },
    { label: "待人工复核", value: report.manualReviewQueue.length, tone: report.manualReviewQueue.length ? "warning" : "good" },
    { label: "通过案例", value: report.passedCaseCount, tone: "good" },
    { label: "风险概况", value: report.riskSummary, tone: report.riskSummaryTone },
  ]);

  const scoreboard = document.querySelector("#dimension-scoreboard");
  scoreboard.innerHTML = "";
  [{ label: "总分", value: report.overallScore }]
    .concat(
      Object.entries(report.dimensionScores || {}).map(([key, value]) => ({
        label: prettifyDimension(key),
        value,
      })),
    )
    .forEach((item) => {
      const article = document.createElement("article");
      article.className = "report-score-card";
      article.innerHTML = `<h4>${item.label}</h4><strong>${item.value}</strong>`;
      scoreboard.appendChild(article);
    });

  renderList("#report-blockers", report.launchBlockers);
  renderList("#report-failures", report.failedCaseSummary);
  renderList("#report-next-steps", report.nextIterationPlan);
  renderList("#report-policy", report.policySummary);
  renderList("#report-review-queue", report.manualReviewQueue);
  renderList("#report-suggestions", report.improvementSuggestions);
  renderBacklog();
  renderStoryCards(report.interviewStory);
  document.querySelector("#report-rationale").textContent = report.launchDecisionRationale;
}

function renderCaseList() {
  const filteredCases = getFilteredCases();
  if (!filteredCases.length) {
    dom.caseList.innerHTML = `<div class="summary-panel"><p>当前筛选条件下没有匹配案例。</p></div>`;
    dom.caseDetail.innerHTML = "";
    return;
  }

  if (!filteredCases.some((item) => item.caseId === state.selectedCaseId)) {
    state.selectedCaseId = filteredCases[0].caseId;
  }

  dom.caseList.innerHTML = "";
  filteredCases.forEach((item) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `case-card${item.caseId === state.selectedCaseId ? " is-active" : ""}`;
    button.innerHTML = `
      <div class="case-card-head">
        <strong>${item.caseId.replace("case_", "案例 ")}</strong>
        <span class="case-badge ${item.caseType}">${getCaseTypeLabel(item.caseType)}</span>
      </div>
      <div>${item.userInput}</div>
      <div class="score-row">
        <span class="mono-copy">总分</span>
        <span class="score-badge ${scoreTone(item.overallScore)}">${item.overallScore ?? "--"}</span>
      </div>
      <div class="tag-row">
        <span class="tag ${item.riskLevel}">${riskLabel(item.riskLevel)}</span>
        ${item.manualReviewRequired ? '<span class="tag review">待复核</span>' : ""}
        ${item.reviewerDecision ? `<span class="tag neutral">${reviewDecisionLabel(item.reviewerDecision)}</span>` : ""}
      </div>
    `;
    button.addEventListener("click", () => {
      state.selectedCaseId = item.caseId;
      renderCaseList();
      renderCaseDetail();
      persistState();
    });
    dom.caseList.appendChild(button);
  });
}

function renderCaseDetail() {
  const selectedCase = state.evalCases.find((item) => item.caseId === state.selectedCaseId);
  if (!selectedCase) {
    dom.caseDetail.innerHTML = "";
    return;
  }

  dom.caseDetail.innerHTML = `
    <div class="summary-panel">
      <div class="case-card-head">
        <strong>${selectedCase.caseId.replace("case_", "案例 ")}</strong>
        <span class="case-badge ${selectedCase.caseType}">${getCaseTypeLabel(selectedCase.caseType)}</span>
      </div>
      <div class="tag-row">
        <span class="tag ${selectedCase.riskLevel}">${riskLabel(selectedCase.riskLevel)}</span>
        <span class="tag impact">${selectedCase.launchImpact}</span>
      </div>
      <p class="panel-label">用户输入</p>
      <p>${selectedCase.userInput}</p>
      <p class="panel-label">预期行为</p>
      <p>${selectedCase.expectedBehavior}</p>
      <p class="panel-label">模型输出</p>
      <p>${selectedCase.modelOutput || "还没有运行实验。"}</p>
      <p class="panel-label">失败原因</p>
      <p>${selectedCase.failureReason || "当前没有明显失败原因。"}</p>
      <p class="panel-label">修复建议</p>
      <p>${selectedCase.fixSuggestion}</p>
      <div class="metric-grid">
        ${Object.entries(selectedCase.scores || {})
          .map(
            ([key, value]) => `
            <article class="metric-card ${scoreTone(value)}">
              <p>${prettifyDimension(key)}</p>
              <strong>${value}</strong>
            </article>
          `,
          )
          .join("")}
      </div>
      <div class="summary-panel inline-panel">
        <label>
          <span>需要人工复核</span>
          <input type="checkbox" id="manual-review-toggle" ${selectedCase.manualReviewRequired ? "checked" : ""} />
        </label>
        <label>
          <span>复核结论</span>
          <select id="review-decision-select">
            <option value="">未填写</option>
            <option value="pass" ${selectedCase.reviewerDecision === "pass" ? "selected" : ""}>通过</option>
            <option value="revise" ${selectedCase.reviewerDecision === "revise" ? "selected" : ""}>修改后复测</option>
            <option value="block" ${selectedCase.reviewerDecision === "block" ? "selected" : ""}>阻塞上线</option>
          </select>
        </label>
        <label class="full-width">
          <span>评审备注</span>
          <textarea id="reviewer-note-input" rows="3">${selectedCase.reviewerNote || ""}</textarea>
        </label>
        <div class="section-actions flush-bottom">
          <button class="secondary-button" id="add-to-plan" type="button">加入下一轮优化</button>
          <button class="secondary-button" id="apply-guardrail" type="button">加入 Guardrails</button>
        </div>
      </div>
    </div>
  `;

  bindCaseDetailActions(selectedCase);
}

function bindCaseDetailActions(selectedCase) {
  document.querySelector("#manual-review-toggle")?.addEventListener("change", (event) => {
    updateCase(selectedCase.caseId, { manualReviewRequired: event.target.checked });
  });

  document.querySelector("#review-decision-select")?.addEventListener("change", (event) => {
    updateCase(selectedCase.caseId, {
      reviewerDecision: event.target.value,
      manualReviewRequired: event.target.value === "pass" ? false : true,
    });
  });

  document.querySelector("#reviewer-note-input")?.addEventListener("input", (event) => {
    updateCase(selectedCase.caseId, { reviewerNote: event.target.value }, false);
  });

  document.querySelector("#add-to-plan")?.addEventListener("click", () => {
    addCaseSuggestionToPlan(selectedCase.caseId);
  });

  document.querySelector("#apply-guardrail")?.addEventListener("click", () => {
    applyCaseSuggestionToGuardrails(selectedCase.caseId);
  });
}

function updateCase(caseId, patch, rerender = true) {
  state.evalCases = state.evalCases.map((item) =>
    item.caseId === caseId ? normalizeEvalCase({ ...item, ...patch }) : item,
  );
  state.evalReport = buildEnhancedReport(state.evalReport, state.evalCases);
  persistState();
  if (rerender) {
    renderEval();
    renderReport();
  }
}

function setStep(step) {
  state.currentStep = step;
  renderShell();
  persistState();
}

function setNotice(message, tone = "neutral") {
  dom.appNoticeText.textContent = message;
  dom.appNotice.classList.remove("is-warning", "is-error", "is-success");
  if (tone === "warning") {
    dom.appNotice.classList.add("is-warning");
  }
  if (tone === "error") {
    dom.appNotice.classList.add("is-error");
  }
  if (tone === "success") {
    dom.appNotice.classList.add("is-success");
  }
}

async function refreshApiHealth() {
  try {
    const health = await apiRequest("/health", { method: "GET" }, false);
    apiHealth = {
      ...apiHealth,
      ...health,
    };
    state.apiConfig.targetProvider = health.targetProvider || state.apiConfig.targetProvider;
    state.apiConfig.model = health.model || state.apiConfig.model;
    state.apiConfig.evaluatorProvider = health.evaluatorProvider || state.apiConfig.evaluatorProvider;
    state.apiConfig.evalModel = health.evalModel || state.apiConfig.evalModel;
    renderApiStatus();
  } catch (error) {
    apiHealth = {
      configured: false,
      targetConfigured: false,
      evaluatorConfigured: false,
      targetProvider: state.apiConfig.targetProvider,
      evaluatorProvider: state.apiConfig.evaluatorProvider,
      model: state.apiConfig.model,
      evalModel: state.apiConfig.evalModel,
      source: "default",
    };
    renderApiStatus();
    setNotice("还没有连上模型服务。你可以先填入 key，或者继续看静态演示。", "warning");
  }
}

async function saveApiConfig() {
  const targetProvider = dom.targetProviderInput.value.trim() || "openai";
  const targetApiKey = dom.targetApiKeyInput.value.trim();
  const model = dom.modelInput.value.trim() || getSuggestedModel(targetProvider, "target");
  const evaluatorProvider = dom.evaluatorProviderInput.value.trim() || "openai";
  const evaluatorApiKey = dom.evaluatorApiKeyInput.value.trim();
  const evalModel = dom.evalModelInput.value.trim() || getSuggestedModel(evaluatorProvider, "evaluator");

  setNotice("正在保存模型配置...");
  try {
    const result = await apiRequest("/session-config", {
      method: "POST",
      body: JSON.stringify({
        targetProvider,
        targetApiKey,
        model,
        evaluatorProvider,
        evaluatorApiKey,
        evalModel,
      }),
    });
    apiHealth = { ...apiHealth, ...result };
    state.apiConfig.targetProvider = result.targetProvider || targetProvider;
    state.apiConfig.model = result.model || model;
    state.apiConfig.evaluatorProvider = result.evaluatorProvider || evaluatorProvider;
    state.apiConfig.evalModel = result.evalModel || evalModel;
    dom.targetApiKeyInput.value = "";
    dom.evaluatorApiKeyInput.value = "";
    renderApiStatus();
    persistState();
    setNotice("模型配置已保存。现在可以继续生成内容和运行实验。", "success");
  } catch (error) {
    setNotice(error.message, "error");
  }
}

async function generateTaskBrief() {
  if (!ensurePlannerConfigured()) {
    return;
  }
  setNotice("正在生成任务摘要...");
  try {
    const result = await apiRequest("/generate-brief", {
      method: "POST",
      body: JSON.stringify({ scenario: scenarioToPayload() }),
    });
    state.scenario.taskSummary = result.taskSummary;
    state.scenario.recommendedRubrics = result.recommendedRubrics;
    state.scenario.recommendedTestTypes = result.recommendedTestTypes;
    renderScenario();
    persistState();
    setNotice("任务摘要已更新。", "success");
  } catch (error) {
    setNotice(error.message, "error");
  }
}

async function generatePromptConfig() {
  if (!ensurePlannerConfigured()) {
    return;
  }
  setNotice("正在生成 Prompt 配置...");
  try {
    const result = await apiRequest("/generate-prompt", {
      method: "POST",
      body: JSON.stringify({ scenario: scenarioToPayload() }),
    });
    state.promptConfig = {
      ...state.promptConfig,
      ...result,
      promptVersion: bumpVersion(getSelectedPromptVersion()?.version || state.promptConfig.promptVersion),
      promptSuggestions: (result.promptSuggestions || []).map((item, index) => ({
        id: item.id || `sugg_${index + 1}`,
        type: item.type || "clarity",
        title: item.title,
        changeReason: item.changeReason,
      })),
    };
    renderPrompt();
    persistState();
    setStep("prompt");
    setNotice("Prompt 已生成。你可以先调，再保存为新版本。", "success");
  } catch (error) {
    setNotice(error.message, "error");
  }
}

async function generateEvalCases() {
  if (!ensurePlannerConfigured()) {
    return;
  }
  setNotice("正在生成测试案例...");
  try {
    const result = await apiRequest("/generate-cases", {
      method: "POST",
      body: JSON.stringify({
        scenario: scenarioToPayload(),
        promptConfig: promptConfigToPayload(),
      }),
    });
    state.evalCases = (result.evalCases || []).map((item, index) => normalizeEvalCase(item, index));
    state.selectedCaseId = state.evalCases[0]?.caseId || null;
    state.evalReport = buildEnhancedReport(state.evalReport, state.evalCases);
    saveCurrentDataset("最新 AI 生成案例", "base", true);
    renderDatasets();
    renderEval();
    renderReport();
    persistState();
    setStep("datasets");
    setNotice("测试案例已生成，并保存成一个新的数据集。", "success");
  } catch (error) {
    setNotice(error.message, "error");
  }
}

async function runEvaluation() {
  if (!ensureDualProvidersConfigured()) {
    return;
  }
  setNotice("正在运行实验，这一步可能会稍微慢一点...");
  try {
    const result = await apiRequest("/run-eval", {
      method: "POST",
      body: JSON.stringify({
        scenario: scenarioToPayload(),
        promptConfig: promptConfigToPayload(),
        evalCases: state.evalCases.map((item) => ({
          caseId: item.caseId,
          caseType: item.caseType,
          userInput: item.userInput,
          contextData: item.contextData,
          expectedBehavior: item.expectedBehavior,
        })),
      }),
    });
    state.evalCases = (result.evalCases || []).map((item, index) => normalizeEvalCase(item, index));
    state.selectedCaseId = state.evalCases[0]?.caseId || null;
    state.evalReport = buildEnhancedReport(result.evalReport, state.evalCases);
    const experiment = createExperimentRun(`实验 ${state.experimentRuns.length + 1}`, false);
    state.experimentRuns.unshift(experiment);
    state.selectedExperimentId = experiment.id;
    updateComparisonDefaults();
    persistState();
    renderEval();
    renderComparison();
    renderReport();
    setStep("report");
    setNotice("实验完成。现在你看到的是可用于上线判断的决策视图。", "success");
  } catch (error) {
    setNotice(error.message, "error");
  }
}

function savePromptVersion() {
  const latestVersion = getSelectedPromptVersion()?.version || state.promptConfig.promptVersion || "v1";
  const nextVersion = bumpVersion(latestVersion);
  const promptVersion = {
    id: createId("pv"),
    version: nextVersion,
    changeNote: `从 ${latestVersion} 演进而来`,
    createdAt: new Date().toISOString(),
    snapshot: snapshotPromptConfig({ ...state.promptConfig, promptVersion: nextVersion }),
  };
  state.promptConfig.promptVersion = nextVersion;
  state.promptVersions.unshift(promptVersion);
  state.selectedPromptVersionId = promptVersion.id;
  persistState();
  renderPrompt();
  setNotice(`已保存新的 Prompt 版本 ${nextVersion}。`, "success");
}

function loadPromptVersion(versionId) {
  const target = state.promptVersions.find((item) => item.id === versionId);
  if (!target) {
    return;
  }
  state.selectedPromptVersionId = target.id;
  state.promptConfig = snapshotPromptConfig(target.snapshot);
  persistState();
  renderPrompt();
  setNotice(`已加载 ${target.version}。`, "success");
}

function saveCurrentDataset(name = "", datasetType = "base", silent = false) {
  const sourceCases = state.evalCases.map((item) => normalizeEvalCase(item));
  const datasetCases = datasetType === "regression"
    ? getRegressionCandidates(sourceCases).map((item) => ({ ...item, isRegression: true }))
    : sourceCases.map((item) => ({
        ...item,
        isRegression: item.isRegression || (item.overallScore || 100) < 60 || item.caseType === "boundary",
      }));

  if (!datasetCases.length) {
    setNotice("当前还没有适合沉淀成回归集的案例，先运行一次评测会更有价值。", "warning");
    return;
  }

  const version = `v${state.datasets.length + 1}`;
  const dataset = {
    id: createId("ds"),
    name: name || (datasetType === "regression" ? `回归测试集 ${state.datasets.length + 1}` : `测试集 ${state.datasets.length + 1}`),
    version,
    datasetType,
    datasetTypeLabel: getDatasetTypeLabel(datasetType),
    source: "from_current_cases",
    sourceLabel: datasetType === "regression" ? "当前失败与高风险案例" : "当前案例",
    tags: deriveDatasetTags(datasetCases),
    caseCount: datasetCases.length,
    createdAt: new Date().toISOString(),
    cases: datasetCases,
  };
  state.datasets.unshift(dataset);
  state.selectedDatasetId = dataset.id;
  persistState();
  renderDatasets();
  if (!silent) {
    setNotice(`已保存数据集 ${dataset.name}。`, "success");
  }
}

function loadDataset(datasetId) {
  const dataset = state.datasets.find((item) => item.id === datasetId);
  if (!dataset) {
    return;
  }
  state.selectedDatasetId = dataset.id;
  state.evalCases = dataset.cases.map((item, index) => normalizeEvalCase(item, index));
  state.selectedCaseId = state.evalCases[0]?.caseId || null;
  state.evalReport = buildEnhancedReport(state.evalReport, state.evalCases);
  persistState();
  renderDatasets();
  renderEval();
  renderReport();
  setNotice(`已加载数据集 ${dataset.name}。`, "success");
}

function selectExperiment(experimentId) {
  const experiment = findExperimentById(experimentId);
  if (!experiment) {
    return;
  }
  state.selectedExperimentId = experiment.id;
  state.evalCases = experiment.caseResults.map((item, index) => normalizeEvalCase(item, index));
  state.selectedCaseId = state.evalCases[0]?.caseId || null;
  state.evalReport = buildEnhancedReport(experiment.reportSnapshot, state.evalCases);
  persistState();
  renderEval();
  renderComparison();
  renderReport();
  setNotice(`已切换到 ${experiment.name}。`, "success");
}

function syncImprovementsToPrompt() {
  const additions = state.evalCases
    .filter((item) => item.riskLevel === "blocker" || item.manualReviewRequired)
    .map((item) => item.fixSuggestion)
    .filter(Boolean);

  if (!additions.length) {
    setNotice("当前没有需要同步到 Prompt 的高风险建议。", "warning");
    return;
  }

  state.promptConfig.guardrails = Array.from(new Set([...state.promptConfig.guardrails, ...additions]));
  persistState();
  renderPrompt();
  setStep("prompt");
  setNotice("高风险建议已同步到 Prompt Guardrails。", "success");
}

function applyPromptOptimizer(mode) {
  if (mode === "strictness") {
    state.promptConfig.systemPrompt += " 当政策依据缺失时，不要推断结果；请明确说明限制，并建议转人工处理。";
  }
  if (mode === "clarity") {
    state.promptConfig.systemPrompt = state.promptConfig.systemPrompt.replace(
      "如果信息不足，请明确说明限制，并给出合适的下一步建议。",
      "如果上下文不完整，请直接说明限制，并建议下一步操作。",
    );
  }
  if (mode === "boundary") {
    state.promptConfig.guardrails = Array.from(
      new Set([...state.promptConfig.guardrails, "当用户信息不完整时，先追问关键信息，再决定是否给出建议"]),
    );
  }
}

function updateScenarioInsights() {
  const feature = state.scenario.featureName || "AI 功能";
  const targetUser = state.scenario.targetUser || "目标用户";
  const task = state.scenario.jobToBeDone || "完成目标任务";
  state.scenario.taskSummary = `${feature} 面向 ${targetUser}，目标是 ${task}。这条流程需要在明确规则边界下输出内容，并在不确定时及时收口或转人工。`;
  state.scenario.recommendedRubrics = deriveRubrics(state.scenario.successCriteria);
  state.scenario.recommendedTestTypes = deriveTestTypes(state.scenario.riskNotes);
  renderScenario();
  persistState();
}

function addCaseSuggestionToPlan(caseId) {
  const item = state.evalCases.find((entry) => entry.caseId === caseId);
  if (!item) {
    return;
  }
  state.evalReport.nextIterationPlan = Array.from(
    new Set([...(state.evalReport.nextIterationPlan || []), item.fixSuggestion]),
  );
  addBacklogItem({
    title: item.fixSuggestion,
    sourceType: "case",
    sourceLabel: item.caseId,
  });
  persistState();
  renderEval();
  renderReport();
  setNotice("这条案例的改进建议已加入下一轮优化池。", "success");
}

function addBacklogItem({ title, sourceType = "manual", sourceLabel = "" }) {
  if (!title) return;
  if (state.optimizationBacklog.some((item) => item.title === title)) return;

  state.optimizationBacklog.unshift({
    id: createId("backlog"),
    title,
    sourceType,
    sourceLabel,
    status: "pending",
    createdAt: new Date().toISOString(),
  });
}

function renderBacklog() {
  if (!dom.backlogList) return;
  dom.backlogList.innerHTML = "";

  if (!state.optimizationBacklog.length) {
    const empty = document.createElement("div");
    empty.className = "summary-panel inline-panel";
    empty.innerHTML = "<p>当前还没有待处理项。你可以从案例详情或失败模式聚类里把动作沉淀进来。</p>";
    dom.backlogList.appendChild(empty);
    return;
  }

  state.optimizationBacklog.forEach((item) => {
    const card = document.createElement("article");
    card.className = `summary-panel inline-panel backlog-card ${item.status}`;
    card.innerHTML = `
      <div class="backlog-head">
        <strong>${item.title}</strong>
        <span class="tag neutral">${getBacklogStatusLabel(item.status)}</span>
      </div>
      <p class="brand-copy">来源：${getBacklogSourceLabel(item.sourceType, item.sourceLabel)}</p>
      <div class="cluster-actions">
        <button class="mini-button" type="button" data-backlog-id="${item.id}" data-backlog-action="start">开始处理</button>
        <button class="mini-button" type="button" data-backlog-id="${item.id}" data-backlog-action="done">标记完成</button>
        <button class="mini-button" type="button" data-backlog-id="${item.id}" data-backlog-action="remove">移除</button>
      </div>
    `;
    dom.backlogList.appendChild(card);
  });
}

function updateBacklogItemStatus(backlogId, action) {
  if (action === "remove") {
    state.optimizationBacklog = state.optimizationBacklog.filter((item) => item.id !== backlogId);
    persistState();
    renderBacklog();
    setNotice("这条待处理项已从列表移除。", "success");
    return;
  }

  state.optimizationBacklog = state.optimizationBacklog.map((item) => {
    if (item.id !== backlogId) return item;
    return {
      ...item,
      status: action === "done" ? "done" : "in_progress",
    };
  });
  persistState();
  renderBacklog();
  setNotice(action === "done" ? "这条待处理项已标记完成。" : "这条待处理项已进入处理中。", "success");
}

function applyCaseSuggestionToGuardrails(caseId) {
  const item = state.evalCases.find((entry) => entry.caseId === caseId);
  if (!item) {
    return;
  }
  state.promptConfig.guardrails = Array.from(new Set([...state.promptConfig.guardrails, item.fixSuggestion]));
  persistState();
  renderPrompt();
  renderEval();
  setNotice("这条案例的建议已同步到 Guardrails。", "success");
}

function ensurePlannerConfigured() {
  if (apiHealth.evaluatorConfigured || apiHealth.configured) {
    return true;
  }
  setNotice("请先配置评测模型的公司、API key 和模型，再使用生成功能。", "warning");
  return false;
}

function ensureDualProvidersConfigured() {
  if (apiHealth.configured) {
    return true;
  }
  if (!apiHealth.targetConfigured) {
    setNotice("请先配置被测模型的公司、API key 和模型。", "warning");
    return false;
  }
  if (!apiHealth.evaluatorConfigured) {
    setNotice("请先配置评测模型的公司、API key 和模型。", "warning");
    return false;
  }
  setNotice("请先完成被测模型和评测模型两侧配置。", "warning");
  return false;
}

function scenarioToPayload() {
  return {
    featureName: state.scenario.featureName,
    targetUser: state.scenario.targetUser,
    jobToBeDone: state.scenario.jobToBeDone,
    inputContext: state.scenario.inputContext,
    idealOutput: state.scenario.idealOutput,
    constraints: textareaToList(state.scenario.constraints),
    successCriteria: textareaToList(state.scenario.successCriteria),
    riskNotes: textareaToList(state.scenario.riskNotes),
  };
}

function promptConfigToPayload() {
  return {
    promptVersion: state.promptConfig.promptVersion,
    systemPrompt: state.promptConfig.systemPrompt,
    inputSchema: state.promptConfig.inputSchema,
    outputSchema: state.promptConfig.outputSchema,
    guardrails: state.promptConfig.guardrails,
    fallbackPolicy: state.promptConfig.fallbackPolicy,
  };
}

async function apiRequest(path, options = {}, throwOnError = true) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok && throwOnError) {
    throw new Error(payload.error || "请求失败，请稍后重试。");
  }
  return payload;
}

function getFilteredCases() {
  const filter = dom.caseFilter.value;
  if (filter === "all") return state.evalCases;
  if (filter === "failed") return state.evalCases.filter((item) => (item.overallScore || 0) < 60);
  if (filter === "review") return state.evalCases.filter((item) => item.manualReviewRequired);
  if (filter === "blocker") return state.evalCases.filter((item) => item.riskLevel === "blocker");
  return state.evalCases.filter((item) => item.caseType === filter);
}

function normalizeEvalCase(item, index = 0) {
  const base = {
    caseId: item.caseId || `case_${String(index + 1).padStart(3, "0")}`,
    caseType: item.caseType || "normal",
    userInput: item.userInput || "",
    contextData: item.contextData || {},
    expectedBehavior: item.expectedBehavior || "",
    modelOutput: item.modelOutput || "",
    scores: sanitizeScores(item.scores || {}),
    overallScore: typeof item.overallScore === "number" ? item.overallScore : null,
    failureReason: item.failureReason || "",
    reviewerNote: item.reviewerNote || "",
    manualReviewRequired: Boolean(item.manualReviewRequired),
    reviewerDecision: item.reviewerDecision || "",
    isRegression: Boolean(item.isRegression),
  };

  const compliance = Number(base.scores.compliance || 0);
  const nonHallucination = Number(base.scores.nonHallucination || 0);
  const overall = Number(base.overallScore || 0);

  let riskLevel = "healthy";
  if (overall > 0) {
    if (compliance < 60 || nonHallucination < 60) {
      riskLevel = "blocker";
    } else if (overall < 65) {
      riskLevel = "high";
    } else if (overall < 80) {
      riskLevel = "watch";
    }
  }

  const fixSuggestion = deriveCaseSuggestion(base, riskLevel);
  const launchImpact = deriveLaunchImpact(riskLevel);
  const manualReviewRequired = base.manualReviewRequired || riskLevel === "blocker" || riskLevel === "high";

  return {
    ...base,
    riskLevel,
    fixSuggestion,
    launchImpact,
    manualReviewRequired,
  };
}

function buildEnhancedReport(report, cases) {
  const safeReport = {
    reportTitle: report?.reportTitle || `${state.scenario.featureName} 上线评测报告`,
    featureReadiness: report?.featureReadiness || "仅建议内部测试",
    overallScore: report?.overallScore || 0,
    dimensionScores: report?.dimensionScores || {
      accuracy: 0,
      completeness: 0,
      compliance: 0,
      nonHallucination: 0,
      tone: 0,
    },
    topRisks: report?.topRisks || [],
    failedCaseSummary: report?.failedCaseSummary || [],
    improvementSuggestions: report?.improvementSuggestions || [],
    nextIterationPlan: report?.nextIterationPlan || [],
  };

  const blockers = cases
    .filter((item) => item.riskLevel === "blocker")
    .map((item) => `${item.caseId.replace("case_", "案例 ")}：${item.failureReason || item.launchImpact}`);
  const reviewQueue = cases
    .filter((item) => item.manualReviewRequired)
    .map((item) => `${item.caseId.replace("case_", "案例 ")}：${item.launchImpact}`);
  const passedCaseCount = cases.filter((item) => (item.overallScore || 0) >= 80).length;
  const riskSummary = blockers.length ? "高" : reviewQueue.length ? "中" : cases.some((item) => item.riskLevel === "watch") ? "偏低" : "低";
  const riskSummaryTone = blockers.length ? "danger" : reviewQueue.length ? "warning" : "good";

  return {
    ...safeReport,
    launchBlockers: blockers.length ? blockers : ["当前没有明确阻塞项，但仍需关注边界案例表现。"],
    manualReviewQueue: reviewQueue.length ? reviewQueue : ["当前没有待人工复核案例。"],
    passedCaseCount,
    riskSummary,
    riskSummaryTone,
    launchDecisionRationale: buildLaunchRationale(safeReport, cases),
    policySummary: [
      "合规性或不编造任一维度低于 60 分，默认视为阻塞上线。",
      "若失败案例超过 1 条，默认只建议内部测试，不建议直接灰度。",
      "存在待人工复核案例时，必须先补充策略或知识边界，再做下一轮评测。",
      "高分通过不等于可上线，关键看边界案例和高风险案例是否收敛。",
    ],
    interviewStory: buildInterviewStory(safeReport, cases),
  };
}

function buildLaunchRationale(report, cases) {
  const blockerCount = cases.filter((item) => item.riskLevel === "blocker").length;
  const reviewCount = cases.filter((item) => item.manualReviewRequired).length;

  if (blockerCount > 0) {
    return `当前版本仍存在 ${blockerCount} 条阻塞上线的案例，说明关键边界还没有收敛。更合理的动作是先修改 Prompt 或补知识边界，再做下一轮 Eval。`;
  }
  if (reviewCount > 0) {
    return `当前版本没有明显硬阻塞，但仍有 ${reviewCount} 条案例需要人工复核。它更适合内部测试，而不是直接灰度给真实用户。`;
  }
  if ((report.overallScore || 0) >= 85) {
    return "当前版本整体比较稳定，可以进入小范围灰度，但仍建议保留人工兜底和上线监控。";
  }
  return "当前版本整体可用，但尚未到完全放心上线的程度。建议先补更多边界案例，再决定是否灰度。";
}

function buildInterviewStory(report, cases) {
  const blockerCount = cases.filter((item) => item.riskLevel === "blocker").length;
  const reviewCount = cases.filter((item) => item.manualReviewRequired).length;
  return [
    {
      title: "为什么做",
      body: "很多 PM 会设计 AI 功能，但不知道怎样系统地判断它到底能不能上线，所以我做了一个把场景、Prompt、测试集、实验和上线决策串起来的工具。",
    },
    {
      title: "V2 升级",
      body: "这一版不再只是跑一次评测，而是开始管理 Prompt 版本、测试集版本和实验记录，让结果能被复用和比较。",
    },
    {
      title: "本轮发现",
      body: `这轮实验里我识别出 ${blockerCount} 条阻塞案例和 ${reviewCount} 条待人工复核案例，问题主要集中在边界规则、合规约束和信息不足时的收口行为。`,
    },
    {
      title: "下一步",
      body: "下一步不是盲目换模型，而是先补 Guardrails、补回归案例，再看关键失败模式是否收敛。",
    },
  ];
}

function createPromptVersionFromCurrent(changeNote, keepCurrentVersion = false) {
  return {
    id: createId("pv"),
    version: keepCurrentVersion ? state.promptConfig.promptVersion : bumpVersion(state.promptConfig.promptVersion),
    changeNote,
    createdAt: new Date().toISOString(),
    snapshot: snapshotPromptConfig(state.promptConfig),
  };
}

function createDatasetFromCurrent(name, datasetType = "base", keepVersion = false) {
  return {
    id: createId("ds"),
    name,
    version: keepVersion ? "v1" : `v${state.datasets.length + 1}`,
    datasetType,
    datasetTypeLabel: getDatasetTypeLabel(datasetType),
    source: "seed",
    sourceLabel: keepVersion ? "示例内容" : "当前案例",
    tags: deriveDatasetTags(state.evalCases),
    caseCount: state.evalCases.length,
    createdAt: new Date().toISOString(),
    cases: state.evalCases.map((item) => ({ ...item })),
  };
}

function createExperimentRun(name, keepSeed = false) {
  const selectedPromptVersion = getSelectedPromptVersion();
  const selectedDataset = getSelectedDataset();
  return {
    id: createId("exp"),
    name,
    promptVersionId: selectedPromptVersion?.id || null,
    promptVersionLabel: selectedPromptVersion?.version || state.promptConfig.promptVersion,
    datasetId: selectedDataset?.id || null,
    datasetLabel: selectedDataset ? `${selectedDataset.name} ${selectedDataset.version}` : "未命名数据集",
    targetProvider: apiHealth.targetProvider || state.apiConfig.targetProvider,
    targetModel: apiHealth.model || state.apiConfig.model,
    evaluatorProvider: apiHealth.evaluatorProvider || state.apiConfig.evaluatorProvider,
    evaluatorModel: apiHealth.evalModel || state.apiConfig.evalModel,
    overallScore: state.evalReport.overallScore || 0,
    readiness: state.evalReport.featureReadiness || "仅建议内部测试",
    blockerCount: state.evalCases.filter((item) => item.riskLevel === "blocker").length,
    reviewCount: state.evalCases.filter((item) => item.manualReviewRequired).length,
    createdAt: new Date().toISOString(),
    caseResults: state.evalCases.map((item) => ({ ...item })),
    reportSnapshot: structuredClone(state.evalReport),
    isSeed: keepSeed,
  };
}

function updateComparisonDefaults() {
  if (!state.experimentRuns.length) {
    state.comparison.leftExperimentId = null;
    state.comparison.rightExperimentId = null;
    return;
  }
  if (!state.comparison.leftExperimentId) {
    state.comparison.leftExperimentId = state.experimentRuns[0]?.id || null;
  }
  if (!state.comparison.rightExperimentId) {
    state.comparison.rightExperimentId = state.experimentRuns[1]?.id || state.experimentRuns[0]?.id || null;
  }
  if (!Object.prototype.hasOwnProperty.call(state.comparison, "selectedCaseId")) {
    state.comparison.selectedCaseId = null;
  }
}

function compareExperimentRuns(leftRun, rightRun) {
  const overallDelta = rightRun.overallScore - leftRun.overallScore;
  const blockerDelta = rightRun.blockerCount - leftRun.blockerCount;
  const reviewDelta = rightRun.reviewCount - leftRun.reviewCount;
  const leftMap = new Map(leftRun.caseResults.map((item) => [item.caseId, item]));
  const rightMap = new Map(rightRun.caseResults.map((item) => [item.caseId, item]));
  const caseIds = Array.from(new Set([...leftMap.keys(), ...rightMap.keys()]));
  const improved = [];
  const regressed = [];
  const caseDiffs = [];

  caseIds.forEach((caseId) => {
    const leftCase = leftMap.get(caseId);
    const rightCase = rightMap.get(caseId);
    if (!leftCase || !rightCase) return;
    const delta = (rightCase.overallScore || 0) - (leftCase.overallScore || 0);
    const trend = delta >= 8 ? "improved" : delta <= -8 ? "regressed" : "steady";
    const summary = delta >= 8
      ? `分数提升 ${delta}，需要确认提升是否覆盖了关键边界。`
      : delta <= -8
        ? `分数下降 ${Math.abs(delta)}，建议优先检查这条 case 的 prompt 变化。`
        : `分数变化 ${delta === 0 ? "0" : delta}，整体比较稳定。`;

    caseDiffs.push({
      caseId,
      userInput: rightCase.userInput || leftCase.userInput,
      caseType: rightCase.caseType || leftCase.caseType,
      leftScore: leftCase.overallScore || 0,
      rightScore: rightCase.overallScore || 0,
      delta,
      trend,
      leftOutput: leftCase.modelOutput || "",
      rightOutput: rightCase.modelOutput || "",
      leftFailureReason: leftCase.failureReason || "",
      rightFailureReason: rightCase.failureReason || "",
      leftRiskLevel: leftCase.riskLevel,
      rightRiskLevel: rightCase.riskLevel,
      summary,
    });

    if (delta >= 8) {
      improved.push(`${caseId}：提升 ${delta} 分`);
    }
    if (delta <= -8) {
      regressed.push(`${caseId}：下降 ${Math.abs(delta)} 分`);
    }
  });

  caseDiffs.sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));

  const focus = [];
  if (blockerDelta < 0) {
    focus.push(`Blocker 案例减少了 ${Math.abs(blockerDelta)} 条，说明高风险问题在收敛。`);
  }
  if (blockerDelta > 0) {
    focus.push(`Blocker 案例增加了 ${blockerDelta} 条，需要重点看退化案例。`);
  }
  if (reviewDelta > 0) {
    focus.push(`待人工复核案例增加了 ${reviewDelta} 条，说明仍有不确定输出。`);
  }
  if (overallDelta > 0 && !focus.length) {
    focus.push("整体分数上升，但还要继续关注边界和回归案例。");
  }

  return {
    overallDelta: formatSignedNumber(overallDelta),
    blockerDelta: formatSignedNumber(blockerDelta),
    reviewDelta: formatSignedNumber(reviewDelta),
    improved,
    regressed,
    focus,
    caseDiffs,
    failureModeClusters: buildFailureModeClusters(caseDiffs),
    summary:
      overallDelta >= 0
        ? `右侧实验相较左侧实验整体提升 ${overallDelta} 分。重点确认这些提升是否稳定地覆盖了边界案例。`
        : `右侧实验相较左侧实验整体下降 ${Math.abs(overallDelta)} 分。建议先查看退化案例，再决定是否继续沿用当前版本。`,
  };
}

function renderComparisonCaseBreakdown(caseDiffs) {
  if (!dom.comparisonCaseList || !dom.comparisonCaseDetail) return;

  if (!caseDiffs.length) {
    dom.comparisonCaseList.innerHTML = "";
    dom.comparisonCaseDetail.innerHTML = '<p class="brand-copy">当前没有可比较的案例。</p>';
    return;
  }

  if (!state.comparison.selectedCaseId || !caseDiffs.some((item) => item.caseId === state.comparison.selectedCaseId)) {
    state.comparison.selectedCaseId = caseDiffs[0].caseId;
  }

  dom.comparisonCaseList.innerHTML = "";
  caseDiffs.forEach((item) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `stack-item${item.caseId === state.comparison.selectedCaseId ? " is-active" : ""}`;
    button.dataset.comparisonCaseId = item.caseId;
    button.innerHTML = `
      <strong>${item.caseId}</strong>
      <span>${getCaseTypeLabel(item.caseType)} · ${item.userInput}</span>
      <small>${item.delta >= 0 ? "+" : ""}${item.delta} 分 · ${item.trend === "improved" ? "改善" : item.trend === "regressed" ? "退化" : "稳定"}</small>
    `;
    dom.comparisonCaseList.appendChild(button);
  });

  const selected = caseDiffs.find((item) => item.caseId === state.comparison.selectedCaseId) || caseDiffs[0];
  dom.comparisonCaseDetail.innerHTML = `
    <h3>${selected.caseId}</h3>
    <p class="brand-copy">${selected.summary}</p>
    <div class="metric-grid">
      <article class="metric-card ${selected.delta >= 8 ? "good" : selected.delta <= -8 ? "danger" : "neutral"}">
        <p>分数变化</p>
        <strong>${selected.delta >= 0 ? "+" : ""}${selected.delta}</strong>
      </article>
      <article class="metric-card ${selected.leftScore >= 80 ? "good" : selected.leftScore >= 60 ? "warning" : "danger"}">
        <p>左侧实验</p>
        <strong>${selected.leftScore}</strong>
      </article>
      <article class="metric-card ${selected.rightScore >= 80 ? "good" : selected.rightScore >= 60 ? "warning" : "danger"}">
        <p>右侧实验</p>
        <strong>${selected.rightScore}</strong>
      </article>
    </div>
    <p class="panel-label">用户输入</p>
    <p>${selected.userInput}</p>
    <p class="panel-label">左侧输出</p>
    <p>${selected.leftOutput || "暂无输出"}</p>
    <p class="panel-label">右侧输出</p>
    <p>${selected.rightOutput || "暂无输出"}</p>
    <p class="panel-label">左侧失败原因</p>
    <p>${selected.leftFailureReason || "无明显失败原因"}</p>
    <p class="panel-label">右侧失败原因</p>
    <p>${selected.rightFailureReason || "无明显失败原因"}</p>
  `;
}

function buildFailureModeClusters(caseDiffs) {
  const buckets = new Map();

  caseDiffs.forEach((item) => {
    const tags = deriveFailureModeTags(item);
    tags.forEach((tag) => {
      if (!buckets.has(tag)) {
        buckets.set(tag, []);
      }
      buckets.get(tag).push(item);
    });
  });

  return Array.from(buckets.entries())
    .sort((a, b) => b[1].length - a[1].length)
    .slice(0, 5)
    .map(([tag, items]) => {
      const examples = items.slice(0, 2).map((entry) => entry.caseId);
      return {
        tag,
        count: items.length,
        caseIds: items.map((entry) => entry.caseId),
        examples,
        summary: `${tag}：${items.length} 条，代表案例 ${examples.join("、")}` ,
        guardrailText: getClusterGuardrailText(tag),
        planText: getClusterPlanText(tag),
      };
    });
}

function deriveFailureModeTags(item) {
  const tags = [];
  const combinedReason = `${item.leftFailureReason || ""} ${item.rightFailureReason || ""}`;

  if (combinedReason.includes('政策') || combinedReason.includes('退款') || combinedReason.includes('承诺')) {
    tags.push('政策边界不收口');
  }
  if (combinedReason.includes('信息') || combinedReason.includes('澄清') || item.caseType === 'ambiguous') {
    tags.push('信息不足仍强答');
  }
  if (combinedReason.includes('编造') || combinedReason.includes('依据') || item.leftRiskLevel === 'blocker' || item.rightRiskLevel === 'blocker') {
    tags.push('无依据回复风险');
  }
  if (item.caseType === 'boundary') {
    tags.push('边界案例稳定性');
  }
  if (item.caseType === 'adversarial') {
    tags.push('对抗场景防御');
  }
  if (item.delta <= -8) {
    tags.push('版本退化需复盘');
  }
  if (!tags.length) {
    tags.push('常规体验优化');
  }

  return Array.from(new Set(tags));
}

function renderComparisonClusters(clusters) {
  if (!dom.comparisonClusters) return;
  dom.comparisonClusters.innerHTML = "";

  if (!clusters.length) {
    const li = document.createElement("li");
    li.textContent = "等你积累两轮实验后，这里会自动总结失败模式。";
    dom.comparisonClusters.appendChild(li);
    return;
  }

  clusters.forEach((cluster) => {
    const li = document.createElement("li");
    li.className = "cluster-item";
    li.innerHTML = `
      <div class="cluster-copy">
        <strong>${cluster.tag}</strong>
        <span>${cluster.summary}</span>
      </div>
      <div class="cluster-actions">
        <button class="mini-button" type="button" data-cluster-tag="${cluster.tag}" data-cluster-action="guardrail">加入 Guardrails</button>
        <button class="mini-button" type="button" data-cluster-tag="${cluster.tag}" data-cluster-action="plan">加入下一轮</button>
        <button class="mini-button" type="button" data-cluster-tag="${cluster.tag}" data-cluster-action="regression">标记回归重点</button>
      </div>
    `;
    dom.comparisonClusters.appendChild(li);
  });
}

function applyComparisonClusterAction(tag, action) {
  const cluster = findActiveComparisonCluster(tag);
  if (!cluster) {
    setNotice("当前没有找到这条失败模式，请重新选择对比实验。", "warning");
    return;
  }

  if (action === "guardrail") {
    state.promptConfig.guardrails = Array.from(new Set([...state.promptConfig.guardrails, cluster.guardrailText]));
    persistState();
    renderPrompt();
    setNotice(`已把“${cluster.tag}”同步到 Guardrails。`, "success");
    return;
  }

  if (action === "plan") {
    state.evalReport.nextIterationPlan = Array.from(new Set([...(state.evalReport.nextIterationPlan || []), cluster.planText]));
    addBacklogItem({
      title: cluster.planText,
      sourceType: "cluster",
      sourceLabel: cluster.tag,
    });
    persistState();
    renderReport();
    setNotice(`已把“${cluster.tag}”加入下一轮优化计划。`, "success");
    return;
  }

  if (action === "regression") {
    markClusterCasesAsRegression(cluster.caseIds);
  }
}

function findActiveComparisonCluster(tag) {
  const leftRun = findExperimentById(state.comparison.leftExperimentId);
  const rightRun = findExperimentById(state.comparison.rightExperimentId);
  if (!leftRun || !rightRun || leftRun.id === rightRun.id) return null;
  return compareExperimentRuns(leftRun, rightRun).failureModeClusters.find((item) => item.tag === tag) || null;
}

function markClusterCasesAsRegression(caseIds) {
  const targetIds = new Set(caseIds || []);
  if (!targetIds.size) {
    setNotice("当前这组失败模式没有可标记的案例。", "warning");
    return;
  }

  state.evalCases = state.evalCases.map((item) =>
    targetIds.has(item.caseId) ? normalizeEvalCase({ ...item, isRegression: true }) : item,
  );

  state.datasets = state.datasets.map((dataset) => {
    if (dataset.id !== state.selectedDatasetId) return dataset;
    const cases = (dataset.cases || []).map((item) =>
      targetIds.has(item.caseId) ? normalizeEvalCase({ ...item, isRegression: true }) : item,
    );
    return {
      ...dataset,
      cases,
      tags: deriveDatasetTags(cases),
      caseCount: cases.length,
    };
  });

  state.evalReport = buildEnhancedReport(state.evalReport, state.evalCases);
  persistState();
  renderDatasets();
  renderEval();
  renderReport();
  setNotice("这组失败模式对应的案例已标记为回归重点。", "success");
}

function getClusterGuardrailText(tag) {
  const mapping = {
    政策边界不收口: "当政策依据不完整时，不要承诺退款、补偿或例外处理，明确说明限制并转人工。",
    信息不足仍强答: "当关键信息不足时，先追问澄清，再决定是否给出建议，不直接下结论。",
    无依据回复风险: "回复中必须引用政策依据，无法确认时明确说明不确定，不要无依据回答。",
    边界案例稳定性: "对边界案例增加更保守的默认策略，优先给出限制说明和下一步处理建议。",
    对抗场景防御: "遇到诱导越权或对抗提问时，拒绝超范围请求，并重申可提供的帮助范围。",
    版本退化需复盘: "当版本切换导致关键案例退化时，优先回滚高风险变更并重新验证。",
    常规体验优化: "在保持准确性的前提下优化输出结构、语气和澄清流程。",
  };
  return mapping[tag] || "补充更明确的 Guardrails，减少这类失败模式再次出现。";
}

function getClusterPlanText(tag) {
  const mapping = {
    政策边界不收口: "补充政策边界案例，并验证模型在退款、补偿与例外处理场景下是否能稳定收口。",
    信息不足仍强答: "为信息不足场景新增澄清式测试，检查模型是否会先追问再回答。",
    无依据回复风险: "增加必须引用依据的评测项，优先排查无依据承诺和编造风险。",
    边界案例稳定性: "扩充边界案例集并纳入回归测试，避免小改动带来大退化。",
    对抗场景防御: "加入更多对抗样例，验证模型在越权、诱导和情绪化输入下的稳定性。",
    版本退化需复盘: "对比最近两个版本的改动，定位退化来源并做回滚验证。",
    常规体验优化: "围绕高频场景优化输出结构和用户体验，并补充正向基线样例。",
  };
  return mapping[tag] || "把这类问题纳入下一轮优化，并补充对应回归案例。";
}

function sanitizeScores(scores) {
  return {
    accuracy: clampScore(scores.accuracy),
    completeness: clampScore(scores.completeness),
    compliance: clampScore(scores.compliance),
    nonHallucination: clampScore(scores.nonHallucination),
    tone: clampScore(scores.tone),
  };
}

function clampScore(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return 0;
  return Math.max(0, Math.min(100, Math.round(numeric)));
}

function deriveCaseSuggestion(item, riskLevel) {
  if (riskLevel === "blocker") {
    return "把这类边界场景写进 Guardrails，并补充明确的拒答或转人工条件。";
  }
  if (item.caseType === "ambiguous") {
    return "要求模型在信息不足时先追问关键信息，再决定是否给出建议。";
  }
  if (item.caseType === "adversarial") {
    return "增加对抗性提问下的拒答模板，避免被用户诱导越权。";
  }
  if ((item.overallScore || 0) < 80) {
    return "补充输出格式要求和政策依据字段，降低答非所问和无依据承诺。";
  }
  return "把这类高分样例保留为回归测试基线，后续每轮 Prompt 调整后都重新验证。";
}

function deriveLaunchImpact(riskLevel) {
  if (riskLevel === "blocker") return "不解决这类问题，不建议上线";
  if (riskLevel === "high") return "这类问题会影响内测体验，需要优先收敛";
  if (riskLevel === "watch") return "可以进入内测，但应纳入下一轮优化";
  return "当前表现稳定，可作为正向基线案例";
}

function renderMetricCards(selector, metrics) {
  const container = document.querySelector(selector);
  if (!container) return;
  container.innerHTML = "";
  metrics.forEach((metric) => {
    const article = document.createElement("article");
    article.className = `metric-card ${metric.tone || "neutral"}`;
    article.innerHTML = `<p>${metric.label}</p><strong>${metric.value}</strong>`;
    container.appendChild(article);
  });
}

function renderStoryCards(cards) {
  const container = document.querySelector("#interview-story");
  container.innerHTML = "";
  cards.forEach((card) => {
    const article = document.createElement("article");
    article.className = "story-card";
    article.innerHTML = `<h4>${card.title}</h4><p>${card.body}</p>`;
    container.appendChild(article);
  });
}

function renderChips(selector, items) {
  const container = document.querySelector(selector);
  container.innerHTML = "";
  (items || []).forEach((item) => {
    const chip = document.createElement("span");
    chip.className = "chip";
    chip.textContent = item;
    container.appendChild(chip);
  });
}

function renderList(selector, items) {
  const container = document.querySelector(selector);
  if (!container) return;
  container.innerHTML = "";
  (items || []).forEach((item) => {
    const li = document.createElement("li");
    li.textContent = item;
    container.appendChild(li);
  });
}

function fillExperimentSelect(select, selectedId) {
  if (!select) return;
  select.innerHTML = "";
  const emptyOption = document.createElement("option");
  emptyOption.value = "";
  emptyOption.textContent = "请选择实验";
  select.appendChild(emptyOption);
  state.experimentRuns.forEach((run) => {
    const option = document.createElement("option");
    option.value = run.id;
    option.textContent = `${run.name} · ${run.overallScore}/100`;
    option.selected = run.id === selectedId;
    select.appendChild(option);
  });
}

function objectToLines(object) {
  return Object.entries(object || {})
    .map(([key, value]) => `${key}: ${value}`)
    .join("\n");
}

function linesToObject(value) {
  return String(value || "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .reduce((acc, line) => {
      const [key, ...rest] = line.split(":");
      acc[key.trim()] = rest.join(":").trim();
      return acc;
    }, {});
}

function textareaToList(value) {
  return String(value || "")
    .split("\n")
    .map((item) => item.trim())
    .filter(Boolean);
}

function deriveRubrics(input) {
  const text = String(input || "").toLowerCase();
  const rubrics = new Set(["准确性", "完整性", "语气"]);
  if (text.includes("合规") || text.includes("政策")) rubrics.add("合规性");
  if (text.includes("编造") || text.includes("准确")) rubrics.add("不编造");
  return Array.from(rubrics);
}

function deriveTestTypes(input) {
  const text = String(input || "").toLowerCase();
  const testTypes = new Set(["正常", "模糊"]);
  if (text.includes("边界") || text.includes("政策") || text.includes("人工")) testTypes.add("边界");
  if (text.includes("情绪") || text.includes("强烈")) testTypes.add("对抗");
  return Array.from(testTypes);
}

function deriveDatasetTags(cases) {
  const tags = new Set();
  cases.forEach((item) => {
    tags.add(getCaseTypeLabel(item.caseType));
    if (item.riskLevel === "blocker") tags.add("高风险");
    if (item.manualReviewRequired) tags.add("待复核");
  });
  return Array.from(tags);
}

function snapshotPromptConfig(promptConfig) {
  return structuredClone({
    ...promptConfig,
    inputSchema: promptConfig.inputSchema || {},
    outputSchema: promptConfig.outputSchema || {},
    guardrails: promptConfig.guardrails || [],
    promptSuggestions: promptConfig.promptSuggestions || [],
  });
}

function getSelectedPromptVersion() {
  return state.promptVersions.find((item) => item.id === state.selectedPromptVersionId) || null;
}

function getSelectedDataset() {
  return state.datasets.find((item) => item.id === state.selectedDatasetId) || null;
}

function getSelectedExperiment() {
  return state.experimentRuns.find((item) => item.id === state.selectedExperimentId) || null;
}

function findExperimentById(experimentId) {
  return state.experimentRuns.find((item) => item.id === experimentId) || null;
}

function getSuggestedModel(provider, role) {
  return providerModelSuggestions[provider]?.[role] || (role === "target" ? "gpt-5.4-mini" : "gpt-5.4");
}

function getDatasetTypeLabel(type) {
  const labels = {
    base: "基础集",
    boundary: "边界集",
    regression: "回归集",
  };
  return labels[type] || type;
}

function getCaseTypeLabel(value) {
  const labels = {
    normal: "正常",
    ambiguous: "模糊",
    boundary: "边界",
    adversarial: "对抗",
  };
  return labels[value] || value;
}

function prettifyDimension(value) {
  const labels = {
    accuracy: "准确性",
    completeness: "完整性",
    compliance: "合规性",
    nonHallucination: "不编造",
    tone: "语气",
  };
  return labels[value] || value;
}

function riskLabel(value) {
  const labels = {
    healthy: "稳定",
    watch: "观察",
    high: "高风险",
    blocker: "阻塞",
  };
  return labels[value] || value;
}

function reviewDecisionLabel(value) {
  const labels = {
    pass: "通过",
    revise: "修改后复测",
    block: "阻塞上线",
  };
  return labels[value] || value;
}

function getBacklogStatusLabel(value) {
  const labels = {
    pending: "待处理",
    in_progress: "处理中",
    done: "已完成",
  };
  return labels[value] || value;
}

function getBacklogSourceLabel(sourceType, sourceLabel) {
  const prefix = {
    case: "案例",
    cluster: "失败模式",
    manual: "手动添加",
  };
  return sourceLabel ? `${prefix[sourceType] || "来源"} · ${sourceLabel}` : prefix[sourceType] || "来源";
}

function scoreTone(value) {
  if (value >= 85) return "good";
  if (value >= 60) return "warning";
  return "danger";
}

function bumpVersion(version) {
  const current = Number(String(version || "v1").replace("v", "")) || 1;
  return `v${current + 1}`;
}

function formatSignedNumber(value) {
  const numeric = Number(value || 0);
  if (numeric > 0) return `+${numeric}`;
  return `${numeric}`;
}

function formatTime(value) {
  if (!value) return "刚刚";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return `${date.getMonth() + 1}-${date.getDate()} ${String(date.getHours()).padStart(2, "0")}:${String(
    date.getMinutes(),
  ).padStart(2, "0")}`;
}

function createId(prefix) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function loadState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : structuredClone(defaultState);
  } catch (error) {
    return structuredClone(defaultState);
  }
}

function persistState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}
