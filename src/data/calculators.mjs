// Interactive calculators (SEO-05A; forecast error and embedding storage added in SEO-05B). Metadata lives here; fields, formulas and result text live in
// public/assets/calc-logic.js, which the build, the browser and tests/calc.test.mjs all run, so there is one copy of
// every formula. The educational text lives in src/content/calculators/<id>.md with the parts "=== summary ===" (answer
// first) and "=== body ===" (## sections), loaded by src/lib/parts.mjs.
// Rules: a calculator never sends its inputs anywhere and stores nothing; every result shown is an estimate with its
// assumptions written next to it; add the page to PAGE_DATES (pending until it goes live) with evidence.
import { loadParts } from '../lib/parts.mjs';
import '../../public/assets/calc-logic.js';

export const CALC = globalThis.AIQPCalc;
export const CALCULATOR_PARTS = ['summary', 'body'];

export const CALCULATORS = [
  {
    id: 'llm-vram-calculator',
    title: 'LLM GPU memory calculator: will the model fit in VRAM?',
    short: 'LLM GPU memory (VRAM)',
    description: 'Estimate the GPU memory an LLM needs for inference: weights at FP32, FP16, INT8 or 4-bit, quantization metadata, KV cache and a runtime allowance.',
    level: 'Intermediate',
    related: { lessons: ['llm-hardware', 'llm-local', 'llm-finetune', 'ops-scale'], tutorials: ['local-llm-vs-cloud-api-cost'], projects: ['c07-local-assistant', 'c08-lora-finetune'], cheats: ['hardware', 'llm-maths'] },
    sources: ['hf-llama-docs', 'hf-kv-cache', 'gqa-paper', 'hf-gguf', 'hf-accelerate-big'],
  },
  {
    id: 'lora-parameter-calculator',
    title: 'LoRA parameter calculator: adapter size and memory',
    short: 'LoRA parameters',
    description: 'Count LoRA adapter parameters from rank and matrix shapes, compare them with the base model and full fine-tuning, and estimate adapter memory.',
    level: 'Intermediate',
    related: { lessons: ['llm-finetune', 'llm-hardware'], tutorials: [], projects: ['c08-lora-finetune'], cheats: ['llm', 'llm-maths'] },
    sources: ['lora-paper', 'peft-lora-ref', 'qlora-paper', 'pytorch-adam'],
  },
  {
    id: 'forecast-error-calculator',
    title: 'Forecast error calculator: MAE, RMSE, MAPE and MASE',
    short: 'Forecast error',
    description: 'Paste actual and forecast values to get MAE, MSE, RMSE, MAPE, MASE and forecast bias, with a chart, an error table and clear rules for zeros.',
    level: 'Beginner',
    related: { lessons: ['ml-timeseries', 'ml-evaluation'], tutorials: ['mlnet-time-series-forecasting'], projects: ['c02-forecast'], cheats: ['metrics', 'ml'] },
    sources: ['fpp3-accuracy', 'fpp3-simple', 'fpp3-tscv'],
  },
  {
    id: 'embedding-storage-calculator',
    title: 'Embedding storage calculator: vector database size',
    short: 'Embedding storage',
    description: 'Estimate vector storage from the number of vectors, dimensions and Float32, Float16 or Int8, plus metadata, index overhead and replicas, in GB and GiB.',
    level: 'Beginner',
    related: { lessons: ['app-embeddings', 'llm-embed-train', 'app-rag', 'app-rag-advanced'], tutorials: [], projects: ['c04-rag-assistant', 'c07-local-assistant'], cheats: ['rag-agents', 'apps'] },
    sources: ['azure-search-vector-size', 'azure-search-vector-storage', 'pgvector', 'qdrant-quantization'],
  },
  {
    id: 'classification-metrics-calculator',
    title: 'Classification metrics calculator: confusion matrix and threshold',
    short: 'Classification metrics',
    description: 'Get accuracy, precision, recall, F1, specificity and more from a confusion matrix, or explore how a probability threshold changes them.',
    level: 'Beginner',
    // A second mode on the same page: its logic is C.defs['classification-threshold-explorer'].
    modes: ['classification-threshold-explorer'],
    related: { lessons: ['ml-evaluation', 'ml-classification', 'ml-model-compare'], tutorials: [], projects: ['c01-churn', 'c03-vision'], cheats: ['metrics', 'ml'] },
    sources: ['sklearn-metrics', 'sklearn-threshold'],
  },
];

export const calculatorsById = Object.fromEntries(CALCULATORS.map((c) => [c.id, c]));
for (const c of CALCULATORS) for (const id of [c.id, ...(c.modes || [])]) if (!CALC.defs[id]) throw new Error(`src/data/calculators.mjs: no logic for ${id} in public/assets/calc-logic.js`);

export function calculatorParts(id) {
  return loadParts('calculators', id, CALCULATOR_PARTS);
}
