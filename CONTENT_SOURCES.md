# Content sources register (AI & ML Quick Path)

Since 2026-11-13 the website links to its sources. The addresses the site may link to are registered in
`src/data/sources.mjs`; `npm run check:links` opens each one and writes the result to `src/data/source-status.json`, and
each page shows that result. This file keeps the research notes: what each source was used for, how it was checked and how
much to trust it. Last link check 2026-11-13: 55 of 61 confirmed; the Deere press release redirected an automated request to a
generic page; five sites (InvestmentNews, Klarna, Indeed, and the OpenAI pages for Moderna and Lowe's) refused the automated
request. Those six need a person to open them. The case facts were re-read against the pages that could be opened (2026-11-13 to 16); corrections and what remains unconfirmed are in `CASE_CHECKS` in `src/data/cases.mjs` and on each case page.

Method: **Seen** = destination read during research for the sibling editions (checked 2026-10-30 to 2026-11-02);
**Listed** = official address not re-opened from the build environment; **Executed** = number produced by code run
in this repository.

## Case studies (facts and results only; workflows are the academy's own designs)

| Case | Source | Topic / fact used | Method | Confidence | Uncertainty |
|---|---|---|---|---|---|
| Morgan Stanley | https://openai.com/index/morgan-stanley/ | Internal assistant; over 98% of advisor teams use it | Seen | Medium | Vendor case study; adoption is not accuracy |
| Morgan Stanley | https://investmentnews.com/fintech/morgan-stanleys-open-ai-powered-solution-for-advisors-has-expanded/254880 | Debrief tool, 28 Jun 2024 | Seen | High | — |
| Morgan Stanley | https://openai.com/index/morgan-stanley/ (re-read 2026-12-04; now titled "Morgan Stanley uses AI evals to shape the future of financial services") | GPT-4 Assistant; Debrief with Whisper and GPT-4, Zoom recordings with client consent, advisor review; eval framework before every deployment; summarisation and translation evals; retrieval tuned with OpenAI; daily regression suite; zero data retention; over 98% of advisor teams; document access 20% to 80%; 7,000 questions to a 100,000-document corpus (quote) | Seen | Medium | Vendor case study, undated; no accuracy figures or definitions published |
| Morgan Stanley | Morgan Stanley press release on the Assistant | Not used | Tried 2026-12-04 | — | Page text is drawn by a script and could not be read |
| Klarna | https://www.klarna.com/international/press/klarna-ai-assistant-handles-two-thirds-of-customer-service-chats-in-its-first-month/ | 2.3M conversations, two-thirds of chats, first month (27 Feb 2024) | Seen (cited by multiple outlets) | High | Launch-month company figure |
| Klarna | https://www.entrepreneur.com/business-news/klarna-ceo-reverses-course-by-hiring-more-humans-not-ai/491396 | May 2025 renewed hiring of human support | Seen | Medium | Based on Bloomberg interview |
| Indeed | https://openai.com/index/indeed/ | +20% started applications, +13% downstream success; fine-tuned smaller model | Seen | Medium | Company A/B results; methods not public |
| Indeed | https://indeed.com/lead/how-indeed-uses-ai-to-provide-better-matching-context-for-job-seekers | Invite to Apply explanations | Seen | High | — |
| Duolingo | https://blog.duolingo.com/duolingo-max/ | Max launch: Explain My Answer, Roleplay, human review | Seen | High | No outcome metric used |
| Duolingo | https://techcrunch.com/2023/03/14/duolingo-launches-new-subscription-tier-with-access-to-ai-tutor-powered-by-gpt-4 | Independent report of launch | Seen | High | — |
| John Deere | https://www.deere.com/en-us/john-deere-news/see-spray-59-percent-herbicide-savings (moved here; re-checked 2026-12-07) | 59% average herbicide mix savings, >1M acres, 2024 | Seen | Medium | Manufacturer figure |
| John Deere | https://uaex.uada.edu/media-resources/news/2025/march/03-10-2025-see-and-spray-research.aspx | 43–59% reduction; seed-bank trade-off | Seen | High | Single region and crop |
| Google DeepMind | https://deepmind.google/blog/deepmind-ai-reduces-google-data-centre-cooling-bill-by-40/ | Up to 40% cooling energy reduction, 15% PUE overhead (2016) | Seen | High | Historical, specific sites |
| Google DeepMind | https://techcrunch.com/2016/07/20/google-unleashes-deepmind-on-energy-hungry-datacenter-cutting-cooling-bill-by-40-percent/ | Independent report | Seen | High | — |
| Intercom | https://www.intercom.com/blog/fin-ai-chatbot-customer-service-improvements | Earlier average resolution rate 41% | Seen | Medium | Undated in search snippet; metric definition is Intercom's |
| Intercom | https://www.intercom.com/learning-center/intercom-vs-liveagent | Current page: 76% average resolution, 8,000+ customers | Seen | Medium | Vendor metric changes over time |
| Intercom | https://www.intercom.com/learning-center/intercom-vs-liveagent (re-read 2026-12-04) | 76% across 12,000+ customers; ecommerce 70–84%; $0.99 per resolved outcome on top of seats | Retired 2026-12-17 (404) | Medium | Replaced by the two rows below; the ecommerce range was removed because no current Intercom page states it |
| Intercom | https://fin.ai/ (read 2026-12-17) | 76% average resolution rate across 12,000+ customers | Seen | Medium | Vendor figure, changes over time |
| Intercom | https://www.intercom.com/pricing (read 2026-12-17) | Fin $0.99 per outcome; usage-based on top of seats for Intercom helpdesk customers; minimum monthly commitment when used with another helpdesk | Seen | Medium | Prices change |
| Intercom | https://www.intercom.com/help/en/articles/7022438-reporting-metrics-attributes | Definitions: involvement; resolution = (confirmed + assumed) / involved, assumed = auto-closed after 3 minutes with no human request and no negative reply; automation = involvement x resolution; deflection also counts customers who left | Seen 2026-12-04 | High | Vendor definitions may change |
| Intercom | https://www.intercom.com/blog/fin-ai-chatbot-customer-service-improvements (re-read 2026-12-04) | 41%, some up to 50%; beta customers +10 percentage points with multi-source answers | Seen | Medium | Older product version |
| Moderna | https://openai.com/index/moderna | mChat, ChatGPT Enterprise, Dose ID | Seen | Medium | Usage counts only |
| Moderna | https://www.biospace.com/moderna-and-openai-collaborate-to-advance-mrna-medicine | 750+ GPTs, >80% mChat adoption (24 Apr 2024 press release) | Seen | High | — |
| Lowe's | https://openai.com/index/lowes | Mylow and Mylow Companion with OpenAI | Seen | Medium | No metric used |
| Lowe's | https://www.prnewswire.com/news-releases/lowes-deploys-first-at-scale-ai-assistant-for-retail-associates-302445687.html | Rollout to 1,700+ stores, 5 May 2025 | Seen | High | Second-hand earnings-call metrics deliberately excluded |
| GitHub | https://github.blog/news-insights/research/research-quantifying-github-copilots-impact-on-developer-productivity-and-happiness/ | 95 developers; 55% faster; CI 21–89%; completion 78% vs 70% | Seen | High | One task, one language |
| GitHub | https://arxiv.org/abs/2302.06590 | Peer research paper on the experiment | Listed | High | — |
| GitHub | https://github.blog/news-insights/research/research-quantifying-github-copilots-impact-in-the-enterprise-with-accenture/ | RCT with Accenture (13 May 2024): PRs +8.69%, merge rate +15%, successful builds +84%; about 30% acceptance; 88% characters retained; 90% more fulfilled; 95% enjoyed coding more; 81.4% installed on day one; 67% used 5+ days a week | Seen 2026-12-04 | Medium | No sample size or intervals published |
| GitHub | https://github.blog/ai-and-ml/github-copilot/how-github-copilot-is-getting-better-at-understanding-your-code/ | Prompt library, neighbouring tabs (+5% relative acceptance), fill-in-the-middle (17 May 2023) | Seen 2026-12-04 | High | — |
| GitHub | https://docs.github.com/en/copilot/concepts/copilot-surfaces/copilot-in-ides | Code referencing: suggestion plus about 150 characters compared with a public-code index; only accepted, unchanged suggestions; matches in less than 1% of inline suggestions | Seen 2026-12-04 | High | Old code-referencing address redirects here |
| GitHub | https://arxiv.org/abs/2108.09293 | Pearce et al.: 89 scenarios, 1,689 programs, about 40% vulnerable (early Copilot) | Seen 2026-12-04 | High | Early product version |
| GitHub | https://github.blog/news-insights/research/research-quantifying-github-copilots-impact-on-developer-productivity-and-happiness/ (re-read 2026-12-04) | Average times 1 h 11 min against 2 h 41 min; survey 73% flow, 87% mental effort | Seen | High | Survey records feelings, not output |
| Toyota | https://cloud.google.com/blog/ja/topics/hybrid-cloud/toyota-ai-platform-manufacturing-efficiency | Factory AI platform; up to ~10,000 hours/year; 6 developers, ~1.5 years | Seen (Japanese and Korean editions) | Medium | English edition URL not confirmed, so the Japanese edition is cited |
| Toyota | https://logisticsviewpoints.com/2025/06/05/people-ai-augmenting-the-supply-chain-workforce/ | Independent summary | Seen | Medium | Secondary source |

## Framework and API facts used in lessons

| Topic | Source | Method | Confidence | Uncertainty |
|---|---|---|---|---|
| LoraConfig defaults r=8, lora_alpha=8, lora_dropout=0.0; scale lora_alpha/r; use_rslora gives lora_alpha/sqrt(r); target_modules="all-linear" (PEFT 0.22.0 docs) | https://huggingface.co/docs/peft/en/package_reference/lora | Seen 2026-12-04 | High | Defaults can change between PEFT versions |
| QLoRA loading: BitsAndBytesConfig(load_in_4bit, nf4, double quant, bf16 compute) then prepare_model_for_kbit_training | https://huggingface.co/docs/peft/en/developer_guides/quantization | Seen 2026-12-04 | High | Not run here (no GPU, no torch) |
| Adapter save/load: save_pretrained writes adapter weights and adapter_config.json; from_pretrained reads base_model_name_or_path | https://huggingface.co/docs/transformers/peft | Seen 2026-12-04 | High | Not run here |
| SFTTrainer accepts a model id string and peft_config=LoraConfig() | https://huggingface.co/docs/trl/en/sft_trainer | Seen 2026-12-04 | High | Argument names change between TRL versions |
| LoRA: 10,000 times fewer trainable parameters and 3 times less GPU memory than full fine-tuning of GPT-3 175B with Adam; no additional inference latency | https://arxiv.org/abs/2106.09685 | Seen (abstract) 2026-12-04 | High | Figures are for the paper's setup |
| QLoRA: 65B model fine-tuned on a single 48GB GPU, preserving 16-bit fine-tuning performance; 4-bit frozen base with LoRA adapters | https://arxiv.org/abs/2305.14314 | Seen (abstract) 2026-12-04 | High | Paper's setup |
| Sentence Transformers: MultipleNegativesRankingLoss (scale 20.0, pairs/triplets/n-tuples), TripletLoss (max(d(a,p) - d(a,n) + margin, 0), default margin 5), CoSENTLoss (pairs with float score) | https://sbert.net/docs/package_reference/sentence_transformer/losses.html | Seen 2026-12-04 | High | — |
| InformationRetrievalEvaluator: MRR@k, nDCG@k, accuracy@k, precision/recall@k, MAP@k | https://sbert.net/docs/package_reference/sentence_transformer/evaluation.html | Seen 2026-12-04 | High | — |
| Latest PyPI releases on 2026-12-04: torch 2.15.0, transformers 5.26.0, peft 0.22.0, trl 1.19.0, datasets 5.2.0, bitsandbytes 0.50.2, sentence-transformers 6.3.0; torch and transformers require Python >= 3.11 | https://pypi.org (JSON API) | Seen 2026-12-04 | High | Not installed or tested together here |
| Decision trees: simple to interpret, little data preparation; can overfit; can be unstable; piecewise constant, not good at extrapolation | https://scikit-learn.org/stable/modules/tree.html | Seen 2026-12-04 | High | Official documentation (scikit-learn 1.9.1) |
| SVM: not scale invariant, scale the data; compute and storage grow rapidly with training vectors; no direct probability estimates | https://scikit-learn.org/stable/modules/svm.html | Seen 2026-12-04 | High | No "tens of thousands" limit is stated on this page, so none is claimed |
| Naive Bayes: decent classifier, bad estimator (predict_proba not to be taken too seriously); extremely fast | https://scikit-learn.org/stable/modules/naive_bayes.html | Seen 2026-12-04 | High | |
| Nearest neighbours: non-generalizing, store the training data; less effective in high dimensions | https://scikit-learn.org/stable/modules/neighbors.html | Seen 2026-12-04 | High | |
| HistGradientBoosting: orders of magnitude faster than GradientBoosting beyond tens of thousands of samples; built-in missing-value support; random forests use bootstrap samples and random feature subsets | https://scikit-learn.org/stable/modules/ensemble.html | Seen 2026-12-04 | High | |
| KMeans needs the number of clusters and scales well; DBSCAN finds areas of high density (min_samples, eps) | https://scikit-learn.org/stable/modules/clustering.html | Seen 2026-12-04 | High | |
| Tree-based models remain state of the art on medium-sized tabular data (~10K samples) | https://arxiv.org/abs/2207.08815 | Seen 2026-12-04 | High | Grinsztajn, Oyallon and Varoquaux, 2022; one benchmark |
| ML.NET: linear trainers fast and cheap; tree trainers generally very accurate but need more resources | https://learn.microsoft.com/dotnet/machine-learning/how-to-choose-an-ml-net-algorithm | Seen 2026-12-04 | Medium | Page last updated 2021 |
| Trend, seasonality (fixed, known period), cycles (not of fixed frequency, usually at least 2 years) | https://otexts.com/fpp3/graphics.html#sec-tspatterns | Seen 2026-12-04 | High | Hyndman and Athanasopoulos, FPP3 2.3 |
| Mean, naive, seasonal naive and drift methods serve as benchmarks | https://otexts.com/fpp3/toolbox.html#sec-simple-methods | Seen 2026-12-04 | High | FPP3 5.2 |
| Minimising MAE gives the median, RMSE the mean; percentage errors infinite/undefined at zero, extreme near zero, need a meaningful zero, penalise negative errors more; MASE scales by the training MAE of naive or seasonal naive | https://otexts.com/fpp3/toolbox.html#sec-accuracy | Seen 2026-12-04 | High | FPP3 5.8 |
| Time series cross-validation: training only on earlier observations; evaluation on a rolling forecasting origin | https://otexts.com/fpp3/toolbox.html#sec-tscv | Seen 2026-12-04 | High | FPP3 5.10 |
| Simple exponential smoothing: weights decrease exponentially; no clear trend or seasonal pattern. Holt-Winters: level, trend and seasonal equations; additive vs multiplicative | https://otexts.com/fpp3/exponential-smoothing.html | Seen 2026-12-04 | High | FPP3 8.1 and 8.3 |
| ARIMA: AR = past values, MA = past forecast errors, I = differencing; stationarity; seasonal ARIMA(p,d,q)(P,D,Q)m with m the seasonal period | https://otexts.com/fpp3/arima.html | Seen 2026-12-04 | High | FPP3 chapter 9 |
| statsmodels SARIMAX(order, seasonal_order=(P,D,Q,s)); ExponentialSmoothing(trend, seasonal, seasonal_periods) with 'add'/'mul' | https://www.statsmodels.org/stable/ (SARIMAX and ExponentialSmoothing reference pages) | Seen 2026-12-04 | High | statsmodels 0.15.0 |
| TimeSeriesSplit: successive training sets are supersets; n_splits, gap, test_size | https://scikit-learn.org/stable/modules/generated/sklearn.model_selection.TimeSeriesSplit.html | Seen 2026-12-04 | High | scikit-learn 1.9.1 |
| ML.NET forecasting tutorial: singular spectrum analysis, ForecastBySsa, Microsoft.ML.TimeSeries, CreateTimeSeriesEngine | https://learn.microsoft.com/dotnet/machine-learning/tutorials/time-series-demand-forecasting | Seen 2026-12-04 | High | Page updated 2026-10-27 |
| Azure ML AutoML forecasting: naive, seasonal naive, average, ARIMA(X), exponential smoothing, plus regression models (LightGBM, XGBoost and others) with lag features | https://learn.microsoft.com/azure/machine-learning/concept-automl-forecasting-methods | Seen 2026-12-04 | High | Page updated 2026-10-19 |
| `GetResponseAsync<T>` structured output (Microsoft.Extensions.AI) | https://learn.microsoft.com/dotnet/api/microsoft.extensions.ai.chatclientstructuredoutputextensions.getresponseasync | Seen | High | `ChatResponse<T>.TryGetResult` used in samples was not separately confirmed; verify with your package version |
| Microsoft Agent Framework 1.0 GA (April 2026), .NET and Python | Visual Studio Magazine 6 Apr 2026; Microsoft TechWiese | Seen | High | — |
| `AsAIAgent`, `ApprovalRequiredAIFunction`, `RunAsync`, sessions | https://learn.microsoft.com/en-us/agent-framework/agents/tools/tool-approval | Seen | High | Doc pages show both `GetNewSessionAsync` and `CreateSessionAsync` across versions; samples use `CreateSessionAsync` |
| LangGraph `interrupt`, `Command(resume=...)`, `InMemorySaver` | https://docs.langchain.com/oss/python/langgraph/interrupts | Seen | High | — |
| LangChain `init_chat_model`, `create_agent`, `with_structured_output`, `@tool` | https://docs.langchain.com/oss/python/langchain/overview | Listed | Medium | Not re-checked this session; LangChain APIs change between versions |
| OWASP Top 10 for LLM Applications 2025 | https://genai.owasp.org/llm-top-10/ | Seen | High | One secondary source reports a 2026 edition (Aug 2026); not verified, so lessons name the 2025 edition and say newer editions may exist |
| Chinchilla ~20 tokens/parameter rule of thumb | https://arxiv.org/abs/2203.15556 | Listed | High | Presented as a rule of thumb, not a law |
| vLLM PagedAttention, continuous batching | https://docs.vllm.ai/, https://arxiv.org/abs/2309.06180 | Listed | High | CLI flags change; lesson marks commands as conceptual |

## Hardware

| Fact | Source | Method | Confidence |
|---|---|---|---|
| GeForce RTX 5090 32 GB, 5080 16 GB, 5070 Ti 16 GB, 5070 12 GB, 5060 Ti 16/8 GB, 5060 8 GB | https://www.nvidia.com/en-us/geforce/graphics-cards/compare/ | Seen | High |
| RTX PRO 6000 Blackwell 96 GB | https://www.nvidia.com/en-us/products/workstations/professional-desktop-gpus/rtx-pro-6000-family/ | Listed (carried from previous edition) | Medium |
| Prices | — | **Not verified; no prices published** | — |

## Numbers produced by code in this repository

| What | Where | Method | Note |
|---|---|---|---|
| Every Python output quoted in the 49 lessons | `examples/quickpath/quickpath.py`, `ml-basics`, `gap-topics`, `ai-extras`, `applied-ai-basics`, `math`, `spam-classifier`, `attention`, `tiny-lm`, `memory-estimate`, `rag-leave-policy`, `agent-returns`, `llm-summarizer` | Executed 2026-11-02/03 (Python 3, NumPy, pandas, scikit-learn) | Synthetic data, fixed seeds. On 2026-11-03, 116 quoted lines from quickpath, ml_basics, applied_basics, gap_topics, ai_extras and math_for_ai were compared automatically with fresh runs: 0 mismatches (machine-dependent timing lines excluded). |
| Serving latency (p50 0.9 ms, p95 1.1–1.2 ms) and batching speed-up (about 1,500×) | `quickpath.py serving`, `quickpath.py batching` | Executed 2026-11-03 | Machine-dependent; lessons say so |
| Registry promotion example (AUC 0.877 vs 0.874 vs 0.848) | `quickpath.py registry` | Executed 2026-11-03 | Synthetic churn data |
| Cache saving (99.2% hit rate, cost 10.00 → 0.08) | `quickpath.py cache` | Executed | Illustrative price, Zipf-like synthetic traffic; real traffic has more unique questions |
| PSI 0.005 / 0.496 | `ml_basics.py drift` | Executed | The 0.1 / 0.25 thresholds are a common industry rule of thumb, not a standard |
| GPU memory estimates on the hardware page | `memory_estimate.py` | Executed | Arithmetic; real use needs more memory |

## Concepts stated from general knowledge (no single source)

Definitions of standard terms (supervised learning, gradient boosting, transformers, LoRA, quantisation,
mixture of experts, speculative decoding, federated learning, feature stores and so on) are textbook material
explained in the guide's own words. Where a lesson names a tool or package (for example FastAPI, MLflow, ML.NET,
`PredictionEnginePool`, ONNX Runtime, Ollama, vLLM, llama.cpp), it describes documented behaviour current at
the review date; package APIs change, so the C# and framework code is labelled with its honest status.

## Corrections from the independent C# review (2026-11-03)

| Lesson | Problem | Fix |
|---|---|---|
| ml-recommenders | Label column named `Score` collides with the trainer's `Score` output, so evaluation compared predictions with themselves | Label renamed to `Label` |
| app-frameworks | MCP stdio server logged to stdout, which is reserved for protocol messages | Console logs sent to stderr |
| app-agents | Approval types are experimental (MEAI001) in some Microsoft.Extensions.AI versions and may be renamed | `#pragma warning disable MEAI001` plus a version note (uncertain finding, kept as a caution) |
| app-responsible | Dictionary lookup could throw for a group with no qualified applicants | `TryGetValue` with "n/a" |
| ops-mlops | Trainer looks for a `Label` column the sample did not define | `Customer` class added with `[ColumnName("Label")]` |
