// Practical tutorials (SEO-04A): step-by-step builds of one complete, tested program each.
// A tutorial differs from a lesson: a lesson explains a concept; a tutorial walks through one implementation from an empty
// folder to a working program. Metadata lives here; the text lives in src/content/tutorials/<id>.md with the parts
// "=== summary ===" (In short, answer first) and "=== body ===" (## sections, one per step), loaded by src/lib/parts.mjs.
// Rules:
//   - `example` is either a complete .NET project (`project`, pinned package versions), which npm run verify:code builds and
//     runs, or a Python program with a C# twin (`twin: true`, also listed in TWIN_PAIRS in scripts/verify-code.mjs). Either way
//     the run fails unless its output contains every "```text Output of examples/..." block the tutorial quotes.
//   - `example.files` names the programs: every ```cs block must be copied from `files.cs` and every ```python block from
//     `files.python`; the build fails if a line is not found.
//   - Dates: add the page to PAGE_DATES (src/data/page-dates.mjs) with evidence; a tutorial without a date entry has no lastmod.
import { loadParts } from '../lib/parts.mjs';

export const TUTORIAL_PARTS = ['summary', 'body'];

export const TUTORIALS = [
  {
    id: 'mlnet-time-series-forecasting',
    title: 'Time-series forecasting in C# with ML.NET: a step-by-step guide',
    description: 'Build a C# sales forecast with ML.NET ForecastBySsa: date split, baselines, window choice, MAE and RMSE, 95% bounds, save and reload. Tested code.',
    level: 'Intermediate',
    minutes: 75,
    language: 'C#',
    tools: ['.NET 10 SDK', 'Microsoft.ML 6.0.0', 'Microsoft.ML.TimeSeries 6.0.0'],
    objectives: [
      'Create a .NET console project with the ML.NET forecasting packages',
      'Split a daily series by date and score two simple baselines first',
      'Configure ForecastBySsa and choose its window on validation data, not on the test set',
      'Measure the forecast with MAE and RMSE and read its 95% confidence bounds',
      'Save the forecasting engine, load it again and forecast the coming week',
    ],
    knowledge: ['Basic C#: classes, lists and LINQ', 'What a training and a test set are'],
    prereqs: ['ml-timeseries', 's-csharp-refresher'],
    related: { lessons: ['ml-timeseries', 'ml-evaluation', 'ops-serving'], projects: ['c02-forecast'], cheats: ['metrics', 'algorithms'], sims: [['Forecasting a monthly series (simulation)', 'lessons/ml-timeseries.html#live-simulation']] },
    example: { folder: 'examples/mlnet-forecasting', project: 'MlnetForecasting.csproj', files: { cs: 'Program.cs' } },
    sources: ['mlnet-ssa-api', 'mlnet-forecast', 'mlnet-forecast-sample', 'nuget-mlnet-timeseries', 'fpp3-accuracy', 'fpp3-tscv'],
  },
  {
    id: 'local-llm-vs-cloud-api-cost',
    title: 'Local LLM vs cloud API: a cost and break-even guide',
    description: 'Compare the cost of a local LLM with a cloud API: input and output tokens, caching, batch, GPU, power, upkeep, break-even and payback. Tested code.',
    level: 'Intermediate',
    minutes: 60,
    language: 'Python and C#',
    tools: ['Python 3.10+ (standard library only)', '.NET 10 SDK (no packages)'],
    objectives: [
      'Price one request with separate input and output tokens, cached input and batch discounts',
      'Check whether a model fits a GPU, counting the KV cache and overhead as well as the weights',
      'Work out the monthly cost of an own GPU, a rented GPU and an API for the same workload',
      'Calculate the break-even volume and the payback period, and recognise when local never pays back',
      'Weigh quality, latency, privacy, reliability and upkeep next to cost',
    ],
    knowledge: ['What tokens are and how API pricing counts them', 'Basic arithmetic with percentages'],
    prereqs: ['llm-local', 'llm-tokens'],
    related: { lessons: ['llm-local', 'llm-hardware', 'ops-scale'], projects: ['c07-local-assistant'], cheats: ['hardware', 'llm'], sims: [['Does a model fit in GPU memory? (simulation)', 'lessons/llm-hardware.html#live-simulation']] },
    example: { folder: 'examples/llm-cost', twin: true, files: { python: 'llm_cost.py', cs: 'dotnet/Program.cs' } },
    sources: ['anthropic-pricing', 'azure-openai-pricing', 'openai-batch', 'hf-gguf', 'ollama', 'vllm'],
  },
  {
    id: 'generative-ai-project-lifecycle',
    title: 'Generative AI project lifecycle: from idea to production, step by step',
    description: 'The 12 stages of a generative AI project, from success metrics to monitoring, with a knowledge assistant example, a checklist and a tested release gate.',
    level: 'Intermediate',
    minutes: 70,
    language: 'Python and C#',
    tools: ['Python 3.10+ (standard library only)', '.NET 10 SDK (no packages)'],
    objectives: [
      'Define a generative AI use case with a baseline and measurable success metrics',
      'Choose between prompting, RAG and fine-tuning for a given problem',
      'Prepare documents with their access permissions so restricted content never reaches the model',
      'Write an evaluation set and acceptance criteria, and block a release that fails them',
      'Version, release, roll back, monitor and improve a generative AI application',
    ],
    knowledge: ['What a large language model and RAG are, in outline', 'Basic project work: requirements and testing'],
    prereqs: ['app-rag', 'app-evals'],
    related: { lessons: ['s-lifecycle', 'app-rag', 'app-evals', 'ops-mlops', 'ops-monitoring'], projects: ['c04-rag-assistant'], cheats: ['rag-agents', 'checklist'], sims: [['Evaluating an AI application (simulation)', 'lessons/app-evals.html#live-simulation']] },
    example: { folder: 'examples/genai-eval', twin: true, files: { python: 'eval_gate.py', cs: 'dotnet/Program.cs' } },
    sources: ['openai-accuracy', 'ms-rag-guide', 'nist-genai-profile', 'owasp-llm', 'ms-genai-observability', 'mlflow'],
  },
  {
    id: 'model-versioning-and-registry',
    title: 'Model versioning and a model registry: a step-by-step guide',
    description: 'Version ML models with lineage, checksums, approval gates, champion aliases and rollback, then do the same in MLflow and Azure Machine Learning.',
    level: 'Intermediate',
    minutes: 60,
    language: 'Python and C#',
    tools: ['Python 3.10+ (standard library only)', '.NET 10 SDK (no packages)'],
    objectives: [
      'Explain the difference between experiment tracking and a model registry',
      'Register immutable model versions with data, code and dependency lineage, metrics and checksums',
      'Write acceptance criteria and reject a candidate that fails them, even when one metric improves',
      'Promote a version with a champion alias, load by alias and roll back to the last approved version',
      'Map each step to MLflow aliases and tags or to Azure Machine Learning model versions',
    ],
    knowledge: ['What training, a test set and a model file are', 'Basic Python or C#: functions and lists'],
    prereqs: ['ops-mlops', 'ml-evaluation'],
    related: { lessons: ['ops-mlops', 'ops-serving', 'ops-monitoring', 'ops-data-debt', 'ml-evaluation'], projects: ['c01-churn'], cheats: ['production', 'checklist'], sims: [['A canary release with a rollback gate (simulation)', 'lessons/ops-mlops.html#live-simulation']] },
    example: { folder: 'examples/model-registry', twin: true, files: { python: 'registry.py', cs: 'dotnet/Program.cs' } },
    sources: ['mlflow-registry', 'mlflow-registry-workflow', 'azureml-models'],
  },
  {
    id: 'causal-inference-ab-testing',
    title: 'Causal inference in practice: A/B testing and difference-in-differences',
    description: 'Measure a causal effect: A/B test conversion rates, absolute and relative effect, sample size, confidence intervals and difference-in-differences.',
    level: 'Intermediate',
    minutes: 75,
    language: 'Python and C#',
    tools: ['Python 3.10+ (standard library only)', '.NET 10 SDK (no packages)'],
    objectives: [
      'Explain treatment, control, counterfactual, confounding and selection bias',
      'Analyse an A/B test: absolute and relative effect, a 95% confidence interval and a z-test',
      'Plan the sample size and tell practical from statistical significance',
      'Estimate an effect with difference-in-differences and show why a before/after comparison misleads',
      'Check pre-trends and run a placebo test without treating them as proof of parallel trends',
    ],
    knowledge: ['Percentages and averages', 'What a probability and a sample are, in outline'],
    prereqs: ['ml-causal', 'ml-bayes'],
    related: { lessons: ['ml-causal', 'ml-bayes', 'ml-evaluation', 'ops-mlops'], projects: [], cheats: ['ml', 'metrics'], sims: [['When a hidden cause fools the averages (simulation)', 'lessons/ml-causal.html#live-simulation']] },
    example: { folder: 'examples/causal-ab', twin: true, files: { python: 'causal_ab.py', cs: 'dotnet/Program.cs' } },
    sources: ['nist-proportion-ci', 'nist-two-proportions', 'mixtape-did', 'whatif-book'],
  },
  {
    id: 'mcp-server-csharp',
    title: 'Build your first MCP server in C# and .NET',
    description: 'Build a working MCP server in C# with the official SDK: a validated tool, a resource, a prompt, stdio transport and a real client test. Tested code.',
    level: 'Intermediate',
    minutes: 60,
    language: 'C#',
    tools: ['.NET 10 SDK', 'ModelContextProtocol 2.4.1', 'Microsoft.Extensions.Hosting 10.0.0'],
    objectives: [
      'Create a .NET console project with the official MCP C# SDK',
      'Write a tool that checks its own input and returns tool errors the model can read',
      'Add a structured result, a resource and a prompt',
      'Run the server over stdio with logs on standard error',
      'Test it with a real MCP client: discovery, calls, errors, shutdown and an older-protocol client',
    ],
    knowledge: ['Basic C#: classes, records and async/await', 'What MCP hosts, clients and servers are (the MCP lesson)'],
    prereqs: ['app-mcp', 's-csharp-refresher'],
    related: { lessons: ['app-mcp', 'app-frameworks', 'app-agents', 'app-security'], projects: ['c05-agent'], cheats: ['apps'], sims: [['One MCP exchange (simulation)', 'lessons/app-mcp.html#live-simulation']] },
    example: { folder: 'examples/mcp-server-csharp', project: 'McpOrdersServer.csproj', files: { cs: ['Program.cs', 'OrderStore.cs', 'OrderTools.cs', 'OrderResources.cs', 'OrderPrompts.cs', 'TestClient.cs'] } },
    sources: ['mcp-csharp-sdk', 'mcp-csharp-docs', 'nuget-mcp', 'mcp-spec', 'mcp-tools-spec', 'mcp-transports', 'mcp-inspector'],
  },
  {
    id: 'mcp-server-python',
    title: 'Build your first MCP server in Python',
    description: 'Build a working MCP server in Python with the official SDK: a validated tool, structured results, a resource, a prompt, stdio and a real client test.',
    level: 'Intermediate',
    minutes: 50,
    language: 'Python',
    tools: ['Python 3.10 or newer', 'mcp 2.3.0 (official MCP Python SDK)', 'A virtual environment (venv)'],
    objectives: [
      'Install the official MCP Python SDK in an isolated virtual environment with a pinned version',
      'Write a tool that checks its own input and returns tool errors the model can read',
      'Add a structured result, a resource and a prompt',
      'Run the server over stdio without breaking the message stream',
      'Test it with the SDK client: discovery, calls, errors, shutdown and an older-protocol client',
    ],
    knowledge: ['Basic Python: functions, type hints and async/await', 'What MCP hosts, clients and servers are (the MCP lesson)'],
    prereqs: ['app-mcp', 's-python-refresher'],
    related: { lessons: ['app-mcp', 'app-frameworks', 'app-agents', 'app-security'], projects: ['c05-agent'], cheats: ['apps'], sims: [['One MCP exchange (simulation)', 'lessons/app-mcp.html#live-simulation']] },
    // venv: the program needs the MCP SDK, so verify:code runs it in examples/mcp-server-python/.venv (never the system Python).
    example: { folder: 'examples/mcp-server-python', venv: true, run: 'test_client.py', files: { python: ['orders_server.py', 'test_client.py'] } },
    sources: ['mcp-python-sdk', 'pypi-mcp', 'mcp-spec', 'mcp-tools-spec', 'mcp-transports', 'mcp-inspector'],
  },
];

export const tutorialsById = Object.fromEntries(TUTORIALS.map((t) => [t.id, t]));

export function tutorialParts(id) {
  return loadParts('tutorials', id, TUTORIAL_PARTS);
}

// The output blocks a tutorial quotes from a real run of its program.
export function quotedOutputs(id) {
  const body = tutorialParts(id).body || '';
  return [...body.matchAll(/^```text Output of examples\/[^\n]*\n([\s\S]*?)^```/gm)].map((m) => m[1]);
}
