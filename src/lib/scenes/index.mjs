// Registry of scene animations: the name used in a lesson's `scene:` line -> the scene module.
import { scene as ragEvidence } from './rag-evidence.mjs';
import * as apps from './apps.mjs';
import * as dlm from './dlm.mjs';
import * as found from './found.mjs';

export const SCENES = {
  'rag-evidence': ragEvidence,
  // Part 6 and Part 7
  'prompt-cache': apps.promptCache, 'embed-search': apps.embedSearch, 'rag-index': apps.ragIndex, 'rag-hybrid': apps.ragHybrid,
  'agent-loop': apps.agentLoop, 'genai-agent': apps.genaiAgent, 'claim-multimodal': apps.claimMulti, 'eval-gate': apps.evalGate,
  'injection': apps.injection, 'lender': apps.lender, 'mlops-gate': apps.mlopsGate, 'drift': apps.drift, 'routing': apps.routing, 'validate': apps.validate,
  // Part 4 and Part 5
  'nn-step': dlm.nnStep, 'backprop': dlm.backprop, 'early-stop': dlm.earlyStopping, 'cnn': dlm.cnn, 'metric': dlm.metric, 'rnn': dlm.rnn,
  'text-pipe': dlm.textPipe, 'speech': dlm.speech, 'attention': dlm.attention, 'tf-block': dlm.tfBlock, 'gan': dlm.gan, 'diffusion': dlm.diffusion,
  'gan-fail': dlm.ganFail, 'msg-pass': dlm.msgPass, 'rl-grid': dlm.rlGrid, 'q-step': dlm.qStep, 'policy-grad': dlm.policyGrad,
  'token-loop': dlm.tokenByToken, 'prefill-decode': dlm.prefillDecode, 'bpe': dlm.bpe, 'sampling': dlm.sampling, 'design-flow': dlm.designFlow,
  'char-train': dlm.charTrain, 'embed-train': dlm.embedTrain, 'lora': dlm.lora, 'dpo': dlm.dpo, 'contamination': dlm.contamination,
  'gpu-fit': dlm.gpuFit, 'spec-decode': dlm.specDecode, 'forgetting': dlm.forgetting, 'scale-tools': dlm.scaleTools, 'lines-to-curve': dlm.linesToCurve,
  // Parts 1 to 3
  'email-filter': found.emailFilter, 'lifecycle': found.lifecycle, 'api-keys': found.apiKeys, 'py-run': found.pyRun, 'cs-run': found.csRun,
  'three-sets': found.threeSets, 'clean-routine': found.cleanRoutine, 'label-agree': found.labelAgree, 'fit-once': found.fitOnce,
  'bfs': found.bfs, 'backtrack': found.backtrack, 'train-loop': found.trainLoop, 'regression': found.regression, 'threshold': found.threshold,
  'bagging': found.bagging, 'kalman': found.kalman, 'confounder': found.confounder, 'dbscan': found.dbscan, 'cross-val': found.crossVal,
  'two-errors': found.twoErrors, 'tune-test': found.tuneTest, 'normal-eq': found.normalEq, 'paired-compare': found.pairedCompare, 'kde': found.kde,
  'recommend': found.recommend, 'neighbour-check': found.neighbourCheck, 'walk-forward': found.walkForward, 'adaboost': found.adaboost, 'kmeans': found.kmeans,
};
