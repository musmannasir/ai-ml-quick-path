# From lesson 'llm-finetune' (llm). Code status: Python executed 2026-12-04 (examples/lora-budget/lora_budget.py) and 2026-11-02 (quickpath.py lora); the TRL and PEFT training code is not run (needs PyTorch, a GPU and a model download); technique snippets added 2026-11-05 are run by npm run verify:code (2026-12-07)
from datasets import load_dataset
from peft import LoraConfig
from trl import SFTConfig, SFTTrainer

data = load_dataset("json", data_files={"train": "train.jsonl", "validation": "val.jsonl"})
trainer = SFTTrainer(
    model="<small open model you are licensed to use>",
    train_dataset=data["train"], eval_dataset=data["validation"],
    peft_config=LoraConfig(r=16, lora_alpha=32, lora_dropout=0.05, target_modules="all-linear", task_type="CAUSAL_LM"),
    args=SFTConfig(output_dir="adapter", num_train_epochs=3, learning_rate=2e-4, eval_strategy="epoch",
                   save_strategy="epoch", load_best_model_at_end=True, seed=42, bf16=True))
trainer.train()
trainer.save_model("adapter")          # saves only adapter_config.json and the adapter weights, not the base model
