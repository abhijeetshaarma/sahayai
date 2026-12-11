# SahayAI Deterministic Rule Engine Specification

## 1. Design Guarantee
SahayAI enforces strict separation between **AI language understanding** (`ai-service`) and **eligibility decision-making** (`core-service`). The LLM extracts structured profile attributes and generates grounded explanations, while all eligibility verdicts (`ELIGIBLE`, `NEED_INFO`, `NOT_ELIGIBLE`) are computed deterministically by the Java 21 rule engine (`com.sahayai.core.rules`).

---

## 2. Composite Rule Tree AST (`RuleNode`)
Each active scheme stores its eligibility rule as a JSON tree in `scheme_rules.rule`, parsed by [`RuleParser`](file:///D:/Projects/SahayAI/core-service/src/main/java/com/sahayai/core/rules/RuleParser.java) and validated on admin mutations by [`RuleValidator`](file:///D:/Projects/SahayAI/core-service/src/main/java/com/sahayai/core/rules/RuleValidator.java):

| Node Type | JSON Shape | Semantics |
|---|---|---|
| `ConditionNode` | `{"field": "<name>", "op": "<op>", "value": <v>}` | Evaluates a single attribute using Kleene logic |
| `AllNode` | `{"all": [ ... ]}` | Logical conjunction (`AND` in Kleene 3-valued logic) |
| `AnyNode` | `{"any": [ ... ]}` | Logical disjunction (`OR` in Kleene 3-valued logic) |
| `NotNode` | `{"not": <node>}` | Logical negation (`TRUE <-> FALSE`, `UNKNOWN -> UNKNOWN`) |

### Supported Leaf Operators (`ConditionNode`)
`eq`, `ne`, `lt`, `lte`, `gt`, `gte`, `in`, `not_in`, `between` (`[min, max]`), and `exists`.

---

## 3. Kleene Three-Valued Logic & Strict `ELIGIBLE` Invariant
Evaluation returns `TruthValue`: `TRUE`, `FALSE`, or `UNKNOWN`, mapped directly to `EligibilityStatus`:
- `TRUE` $\rightarrow$ `ELIGIBLE` (*Confirmed / Eligible*)
- `UNKNOWN` $\rightarrow$ `NEED_INFO` (*Needs Info*)
- `FALSE` $\rightarrow$ `NOT_ELIGIBLE` (*Not Eligible*)

### Strict Invariant Guard (`RuleEngineService`)
In [`RuleEngineService`](file:///D:/Projects/SahayAI/core-service/src/main/java/com/sahayai/core/rules/RuleEngineService.java):
- A scheme is classified **`ELIGIBLE`** **only** if all mandatory rule conditions in its non-short-circuiting [`RuleCheckTrace`](file:///D:/Projects/SahayAI/core-service/src/main/java/com/sahayai/core/rules/RuleCheckTrace.java) evaluate to `TRUE` (`verifiedConditions == totalConditions` with zero `UNKNOWN` and zero `FALSE` conditions).
- Unverified mandatory criteria (e.g., unconfirmed `secc_bpl_eligible` on **AB-PMJAY** or `notified_institution` on **PM-Vidyalaxmi**) are forced to **`NEED_INFO`** with exact missing fields listed, never promoted into `ELIGIBLE`.

---

## 4. Validated Citizen Profile Registry (`ProfileFieldRegistry`)
[`ProfileFieldRegistry`](file:///D:/Projects/SahayAI/core-service/src/main/java/com/sahayai/core/profile/ProfileFieldRegistry.java) governs **19 structured attributes**:
- **Numeric:** `age`, `land_acres`, `annual_income` (strict `"< X"` normalized to `X - 1`, e.g., `"less than 5 lakhs"` $\rightarrow$ `499999`)
- **Boolean:** `disability`, `owns_pucca_house`, `secc_bpl_eligible`, `notified_institution`, `pregnant_lactating`, `ex_servicemen_dependent`, `minority_community`
- **Enumerated / Normalized:** `gender`, `occupation`, `social_category` (`GENERAL`/`OBC`/`SC`/`ST`/`EWS`), `marital_status`, `education_level` (`none`/`primary`/`secondary`/`higher_secondary`/`graduate`/`postgraduate`/`iti_diploma`), `course_level` (`school`/`higher_secondary`/`undergraduate`/`postgraduate`/`diploma_iti`/`phd`), `residence_type` (`urban`/`rural`), `state` (all 28 States + 8 UTs normalized via [`IndiaStateRegistry`](file:///D:/Projects/SahayAI/core-service/src/main/java/com/sahayai/core/registry/IndiaStateRegistry.java)), and `district`.

Contradiction detection (`detectProfileContradictions`) flags ambiguities such as `"student"` combined with `education_level = graduate` without confirmed `course_level`.

---

## 5. Unified Ranking, Next-Question Selection, Near-Miss & Benefit Stacking
- **Unified Ranking ([`IntentClassifier`](file:///D:/Projects/SahayAI/core-service/src/main/java/com/sahayai/core/rules/IntentClassifier.java)):** Ranks every evaluated scheme identically across chat summaries, UI cards, and API responses by `(statusRank, -rankingScore, slug)`, combining query intent relevance, rule verification ratio, missing-field proximity, and benefit magnitude.
- **Next-Question Selector ([`NextQuestionSelector`](file:///D:/Projects/SahayAI/core-service/src/main/java/com/sahayai/core/rules/NextQuestionSelector.java)):** Selects the highest-impact unverified profile field unlocking the largest number of `NEED_INFO` schemes.
- **Near-Miss Insights ([`NearMissService`](file:///D:/Projects/SahayAI/core-service/src/main/java/com/sahayai/core/rules/NearMissService.java)):** Identifies schemes missed by narrow numeric margins (`annual_income`, `age`, `land_acres`) for immediate What-If simulation.
- **Benefit Stacker & Conflict Detection ([`BenefitStackerService`](file:///D:/Projects/SahayAI/core-service/src/main/java/com/sahayai/core/rules/BenefitStackerService.java)):** Separates benefits into **Cash per Year**, **One-Time Grants**, **Estimated Loan Interest Savings**, and **Health Cover (Per Family Limit)** while flagging mutually exclusive/overlapping program families (`FARMER_PM_KISAN_COMBINED`, `HEALTH_HOSPITALIZATION_COVER`, `HOUSING_CAPITAL_GRANT`, `SOCIAL_SECURITY_PENSION`, `CONTRIBUTORY_PENSION`, `MATERNITY_CASH_GRANT`, `POST_MATRIC_SCHOLARSHIP`, `ENTERPRISE_CREDIT_OVERLAP`).
