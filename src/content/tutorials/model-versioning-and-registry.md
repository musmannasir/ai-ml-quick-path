=== summary ===
Version a model the way you version code. Every trained model becomes an immutable, numbered version. Each version records its artifact checksum, data snapshot, code commit, dependencies, parameters and evaluation results. A written gate approves or rejects each candidate. An alias such as "champion" names the version that serving loads, so promotion and rollback only move the alias and never rebuild anything. An append-only audit trail records every change. This guide builds a small educational registry in Python with a C# twin that prints the same lines. The registry registers four versions, rejects two of them, promotes one, rolls back after a monitoring alert and refuses a tampered file. The guide then shows the same steps in MLflow and Azure Machine Learning. The small registry is for learning only and does not replace MLflow.

=== body ===
## Why model versioning matters

A model is the product of three things: code, data and settings. Change any one and you get a different model, even if the file name stays the same. Without versions, nobody can answer the questions that matter when something goes wrong:

- Which model made this prediction last Tuesday?
- What data and code produced it, and can we rebuild it?
- Was it tested against the agreed criteria, and who approved it?
- What did production run before, and how fast can we go back to it?

The lesson [MLOps: versioning, pipelines and safe releases](lesson:ops-mlops) explains why code, data and model are versioned together. This tutorial builds the registry part step by step, with one made-up example: a churn classifier for a subscription business, as in [Capstone 1](project:c01-churn).

## Experiment tracking versus a model registry

Teams often mix up two tools that work together:

```diagram compare Experiment tracking and a model registry
note: Tracking keeps every attempt. The registry keeps the few models that matter for release, with their status.
## Experiment tracking | process
- Logs every run: parameters, metrics, files
- Hundreds of runs, most thrown away
- Answers: which settings worked best?
## Model registry | store
- Holds named models and numbered versions
- Each version links to the run that made it
- Answers: what is approved and what runs?
```

In MLflow, a registered model "contains versions, aliases, tags, and other metadata", and each version links to the run or logged model that produced it ([MLflow Model Registry](source:mlflow-registry)). The same split exists in Azure Machine Learning, where job outputs are registered as models ([Register and work with models](source:azureml-models)).

## Artifacts and immutable versions

The **artifact** is the saved model file (or folder) that serving loads. Registering it creates a new **version number**: 1, 2, 3 and so on. A version is a record that never changes. If you retrain, you register version 4; you never overwrite version 3.

Real registries apply the same rule. Azure Machine Learning lets you update only a model's description and tags and says all other properties are immutable ([Register and work with models](source:azureml-models)). In the example registry, a version is stored as a tuple, so its fields cannot change, and any attempt to edit one is refused:

```python registry.py: a version cannot change (run by npm run verify:code)
def update(self, version, field, value):
    if field != "description":
        raise PermissionError(f"version {version} is immutable: '{field}' cannot change; register a new version")
```

## Lineage: data, code and dependencies

**Lineage** is the chain from a prediction back to everything that produced it. Record at least:

- **Data:** a snapshot name and a checksum of the exact training data, so a silent change is visible.
- **Code:** the commit of the training code.
- **Dependencies:** the language and library versions, because a library upgrade can change results.
- **Parameters:** the settings used for training.

```python registry.py: what each version records (run by npm run verify:code)
entry = (("version", version), ("checksum", sha(artifact)), ("data", sha(data_snapshot)), ("commit", commit),
         ("deps", deps), ("params", params), ("auc", auc), ("gap", gap), ("p95", p95))
self.versions.append(entry)     # a tuple: the record cannot be changed after registration
```

## Evaluation metrics and checksums

Each version also stores its **evaluation results** on a frozen test set that no candidate trains on. In the example these are AUC (ranking quality, see [Measuring models honestly](lesson:ml-evaluation)), a fairness gap (the difference in recall between customer groups) and the 95th percentile prediction time.

A **checksum** is a short fingerprint of a file's bytes, here the first 12 characters of a SHA-256 hash. Store it when you register, and check it again before loading. If one byte of the artifact changes, the checksum changes, and the loader refuses the file. The data checksum works the same way: versions 1 and 2 share one data checksum because they trained on the same snapshot.

```text Output of examples/model-registry/registry.py (executed)
version  checksum      data          commit   params                 AUC    gap   p95
  v1     40e2ca85267d  ed926e5e362f  a1c9e04  logistic C=1.0         0.861  0.03   12 ms
  v2     75e0f6e31bd6  ed926e5e362f  b7d21f3  gboost n=300 depth=4   0.874  0.08   34 ms
  v3     732f426c09c3  999fd0aee8cd  c3e8a10  gboost n=200 depth=3   0.879  0.04   31 ms
  v4     a2a41a09cc08  999fd0aee8cd  d90b6c2  gboost n=120 depth=3   0.876  0.03   22 ms
```

All four models, their metrics, commits and data files are made up.

## Champion and candidate aliases

An **alias** is a movable name that points to one version. Serving code asks for "champion" and never hard-codes a version number. Promotion and rollback then become one change: move the alias.

- **candidate:** the version under test.
- **champion:** the version production serves.

MLflow describes an alias as a "mutable, named reference" to a version, loaded with a URI such as `models:/MyModel@champion`. It also notes that the older model stages (Staging, Production, Archived) are deprecated since MLflow 2.9.0 ([Model Registry workflows](source:mlflow-registry-workflow)). Use aliases and tags in new work.

```diagram flow The life of one version
note: Aliases move between versions; the versions themselves never change.
- Register | new immutable version with lineage and checksum | input
- candidate alias | the version under test | process
- Gate | written criteria against the champion | model
- champion alias | serving loads this version | output
- Rollback | alias moves back to the last approved version | warn
```

## Validation and approval gates

Write the acceptance criteria **before** you train, so nobody tunes the rules to fit a favourite model:

```python registry.py: the acceptance criteria (run by npm run verify:code)
MIN_AUC = 0.80           # absolute floor on the frozen test set
MIN_GAIN = 0.005         # must beat the current champion by at least this much
MAX_FAIRNESS_GAP = 0.05  # largest allowed difference in recall between customer groups
MAX_P95_MS = 50          # 95th percentile prediction time in milliseconds
```

```maths Does a candidate beat the champion by enough?
situation: The champion (v1) has AUC 0.861. Candidate v3 has 0.879. Later, candidate v4 has 0.876 while v3 is champion. The rule asks for a gain of at least 0.005. Made-up scores.
find: Which candidates clear the gain rule?
step: Gain of v3 over v1 | 0.879 − 0.861 = 0.018
step: Gain of v4 over v3 | 0.876 − 0.879 = −0.003
result: v3 gains 0.018, more than 0.005, so it passes this rule. v4 scores lower than the champion, so it fails.
why: A registry gate compares each candidate with the current champion on the same frozen test set. A slightly different score may be noise; the lesson on MLOps shows how to judge that with a standard error.
```

Each candidate is checked in turn, and the decision is stored as a tag (`validation_status`) and in the audit trail:

```python registry.py: validate and promote or reject (run by npm run verify:code)
fails = gate(e, champion)
if fails:
    reg.set_tag(when, v, "validation_status", "rejected")
else:
    reg.set_tag(when, v, "validation_status", "approved")
    reg.set_alias(when, "champion", v)
```

```text Output of examples/model-registry/registry.py (executed)
Gate: AUC >= 0.80, gain over champion >= 0.005, fairness gap <= 0.05, p95 <= 50 ms
  v1: approved and promoted to champion
  v2: REJECTED, fairness gap 0.08 above 0.05
  v3: approved and promoted to champion
  v4: REJECTED, AUC 0.876 does not beat champion 0.879 by 0.005
```

Note version 2. It has a better AUC than version 1, yet it is rejected because its fairness gap breaks a rule. A gate with several criteria stops a model that wins on one number and fails on another. In a real team, a person also signs the approval; the tag records the decision, not the judgement behind it.

## Deployment and rollback

Serving resolves the alias, verifies the checksum, and loads that version:

```text Output of examples/model-registry/registry.py (executed)
champion -> v3: checksum 732f426c09c3 verified, data 999fd0aee8cd, commit c3e8a10, python 3.12, scikit-learn 1.6.1
edit refused: version 2 is immutable: 'auc' cannot change; register a new version
rollback: champion -> v1 (last approved version before v3); no retraining, no redeploy of code
```

Two days after release, monitoring raises an alert: recall for new customers fell. The fix is not to retrain in a hurry. Move the champion alias back to the last **approved** version (version 2 is skipped because it was rejected), and investigate version 3 offline. Rollback is fast because the old version still exists, unchanged, with its artifact and checksum. [Serving a model as an API](lesson:ops-serving) covers reloading a model in a running service.

## Monitoring, governance and audit trails

The registry is also the record auditors and incident reviewers read. Every registration, tag and alias move is appended with its date, and nothing is ever deleted:

```text Output of examples/model-registry/registry.py (executed)
Audit trail
  2026-11-02  registered version 1 (checksum 40e2ca85267d)
  2026-11-02  alias candidate: none -> v1
  2026-11-02  tag version 1: validation_status=approved
  2026-11-02  alias champion: none -> v1
```

For governance, add who made each change (real registries record the user), keep rejected versions instead of deleting them, and link monitoring alerts to the version they concern. [Monitoring models and AI apps in production](lesson:ops-monitoring) covers which signals to watch. To judge whether a new champion really improves business results, test it against the old one on live traffic, as in [Causal inference in practice: A/B testing and difference-in-differences](tutorial:causal-inference-ab-testing).

## Practical failure scenarios

| What goes wrong | What the registry gives you | In the example |
|---|---|---|
| A better-scoring model is unfair or too slow | A multi-criteria gate rejects it | v2 rejected on fairness gap |
| A new model is no better than production | The gain rule rejects it | v4 rejected |
| Production degrades after release | An alias rollback to the last approved version | champion moved from v3 to v1 |
| Someone edits a model's recorded metrics | Immutable versions refuse the edit | edit of v2 refused |
| A model file is overwritten in storage | The checksum check refuses to load it | v1 load refused below |
| Nobody knows what data trained a model | Data checksum and commit on every version | lineage columns in the table |

```text Output of examples/model-registry/registry.py (executed)
load refused: checksum mismatch for version 1: refusing to load a changed artifact
```

When the checksum check fails, the service should keep the model it already has loaded and raise an alert. Then restore the file from a protected copy, or register a fresh, verified version. Never load an artifact whose checksum does not match. [Data validation and technical debt in ML systems](lesson:ops-data-debt) describes more ways data and model files drift without anyone noticing.

## The same steps in MLflow

MLflow's Model Registry has all of these parts: registered models, numbered versions linked to runs, tags and aliases. The calls below follow the names on the [MLflow workflow page](source:mlflow-registry-workflow) as read on 7 December 2026. They need an MLflow installation and a tracking store, so they were not run here; check them against your MLflow version.

```python register_with_mlflow.py (MLflow 3; syntax-checked, not run)
import mlflow
from mlflow import MlflowClient

client = MlflowClient()
name = "churn-classifier"

# Register the model logged by a training run (run_id comes from mlflow.start_run).
mv = mlflow.register_model(f"runs:/{run_id}/model", name)
client.set_model_version_tag(name, mv.version, "data_sha256", data_hash)

# After the gate passes: record the decision and move the alias.
client.set_model_version_tag(name, mv.version, "validation_status", "approved")
client.set_registered_model_alias(name, "champion", mv.version)

# Serving loads by alias, never by a hard-coded version.
model = mlflow.pyfunc.load_model(f"models:/{name}@champion")

# Rollback: point the alias at the last approved version.
client.set_registered_model_alias(name, "champion", "1")
```

The deprecated stage transitions (`transition_model_version_stage`) still appear in older tutorials. Prefer aliases for "which version serves" and tags for "what was decided".

## The same steps in Azure Machine Learning

Azure Machine Learning registers models in a workspace, gives each one a name and version, and allows only the description and tags to change later ([Register and work with models](source:azureml-models)). With the Azure CLI `ml` extension:

```text Azure CLI (from the Microsoft Learn page; not run, needs an Azure subscription)
az ml model create --name churn-classifier --version 3 --path ./model
az ml model show --name churn-classifier --version 3
az ml model update --name churn-classifier --version 3 --set description="approved 2026-11-16"
az ml model archive --name churn-classifier --version 2
```

The Python SDK (`azure-ai-ml`) offers the same operations as `ml_client.models.create_or_update(...)`, `ml_client.models.get(name=..., version=...)` and `ml_client.models.archive(...)`. Archiving hides a version from lists but keeps it available, which suits rejected versions you must keep for the audit. Azure Machine Learning can also use MLflow's registry API, so the MLflow calls above are one option there too.

Choose by where your team already works: MLflow is open source and runs anywhere, while Azure Machine Learning adds workspace permissions and managed storage.

## The complete program

The educational registry as stored in the repository. The Python program and its C# twin print exactly the same lines, checked by `npm run verify:code`. Replace the made-up models and metrics with your own, or better, use a real registry.

```python registry.py (examples/model-registry; run by npm run verify:code)
@include examples/model-registry/registry.py
```

```cs Program.cs (examples/model-registry/dotnet; compiled and run by npm run verify:code, same output as the Python program)
@include examples/model-registry/dotnet/Program.cs
```
