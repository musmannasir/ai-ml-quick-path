// The example programs that scripts/run-examples.mjs and scripts/verify-code.mjs execute, in ONE list.
// Each entry is [folder under examples/, [program, ...arguments]] and runs exactly ONE program.
// checkRuns() is the regression check: it fails when an entry hides a second program among the arguments
// (python only runs the first file; the rest become arguments), when a folder or program is missing,
// or when an entry is listed twice.
import { existsSync } from 'node:fs';
import { join } from 'node:path';

export const RUNS = [
  ['spam-classifier', ['spam_classifier.py']], ['attention', ['attention_toy.py']], ['tiny-lm', ['tiny_char_lm_numpy.py']],
  ['memory-estimate', ['memory_estimate.py']], ['rag-leave-policy', ['rag_leave_policy.py']], ['agent-returns', ['returns_workflow.py']],
  ['llm-summarizer/python', ['summarize.py', '--offline']], ['llm-summarizer/python', ['-m', 'unittest', 'test_summary_schema.py']],
  ['ml-basics', ['ml_basics.py']], ['applied-ai-basics', ['applied_basics.py']],
  ['quickpath', ['quickpath.py']], ['math', ['math_for_ai.py']], ['ai-extras', ['ai_extras.py']], ['gap-topics', ['gap_topics.py']],
  ['generalisation', ['generalisation.py']], ['model-compare', ['model_compare.py']], ['linear-deeper', ['linear_deeper.py']],
  ['boosting', ['adaboost.py']], ['clustering', ['clustering.py']], ['seeing-data', ['see_data.py']], ['patterns', ['patterns.py']],
  ['backprop', ['autograd.py']], ['nlp-classic', ['text_basics.py']], ['vision-more', ['vision_more.py']], ['gen-more', ['gen_more.py']],
  ['rl-value', ['rl_value.py']], ['rl-policy', ['rl_policy.py']], ['mcp-basics', ['mcp_messages.py']], ['support-assistant', ['support_assistant.py']],
  ['case-studies', ['copilot_study.py']], ['case-studies', ['ms_permission_rag.py']], ['case-studies', ['fin_metrics.py']],
  ['lora-budget', ['lora_budget.py']], ['lora-train', ['lora_train.py']], ['embed-search', ['semantic_search.py']], ['embed-train', ['retrieval_metrics.py']], ['forecasting', ['forecast_baselines.py']], ['llm-cost', ['llm_cost.py']], ['genai-eval', ['eval_gate.py']], ['model-registry', ['registry.py']], ['causal-ab', ['causal_ab.py']],
  ['search-games', ['search.py']], ['logic-planning', ['logic.py']], ['causal', ['causal.py']], ['bayes', ['bayes.py']],
  ['data-validation', ['validate.py']], ['embed-train', ['embed_train.py']], ['paradigms', ['paradigms.py']],
  ['refreshers', ['refresher_python.py']], ['refreshers', ['refresher_csharp.py']],
  ['sim-nn', ['nn_playground.py']], ['sim-tokens', ['bpe_tokens.py']], ['sim-tokens', ['gen_tokens.py']],
  ['sim-attention', ['attention_forward.py']], ['sim-supervised', ['algorithms.py']], ['sim-training', ['dynamics.py']],
  ['sim-backprop', ['graph.py']], ['sim-core', ['core.py']], ['sim-llm', ['llm.py']], ['sim-dl', ['dl.py']], ['sim-ai', ['ai.py']],
  ['sim-apps', ['apps.py']], ['sim-ops', ['ops.py']],
];

// Returns a list of problems (empty when every entry runs exactly the one program it names).
export function checkRuns(exampleDir, runs = RUNS) {
  const problems = [], seen = new Set();
  for (const [dir, args] of runs) {
    const key = `${dir} ${args.join(' ')}`;
    if (seen.has(key)) problems.push(`listed twice: ${key}`);
    seen.add(key);
    const prog = args[0] === '-m' ? args[2] : args[0];
    const rest = args[0] === '-m' ? args.slice(3) : args.slice(1);
    if (!prog || !prog.endsWith('.py')) problems.push(`no program file: ${key}`);
    const hidden = rest.filter((a) => a.endsWith('.py'));
    if (hidden.length) problems.push(`${dir}: ${hidden.join(', ')} would be passed to ${prog} as an argument and never run; give each program its own entry`);
    if (!existsSync(join(exampleDir, dir))) problems.push(`missing folder: examples/${dir}`);
    else if (prog && !existsSync(join(exampleDir, dir, prog))) problems.push(`missing program: examples/${dir}/${prog}`);
  }
  return problems;
}
