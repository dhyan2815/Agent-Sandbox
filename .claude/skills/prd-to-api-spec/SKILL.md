---
name: prd-to-api-spec
description: Transforms a Product Requirements Document (PRD) into a complete, framework-agnostic API specification. Use this skill whenever a user provides a PRD, feature brief, product doc, or requirements document and wants an API spec, endpoint list, REST contract, or backend spec generated from it. Also trigger when the user says things like "turn this PRD into an API", "generate endpoints from requirements", "what APIs do I need for this feature", "create an API spec from this doc", or "help me design the backend for this product". The skill performs a structured gap analysis before generating the spec — it will ask the user about every missing detail rather than making assumptions, ensuring the final spec is safe to implement and integrate with the frontend.
---

# PRD to API Spec

Transforms a PRD into a complete, implementable, framework-agnostic API specification — covering endpoints,
request/response schemas, auth rules, error contracts, and business logic constraints.

**Critical rule: Never assume. Never infer silently. If information is missing, ask first.**

---

## Phase 1 — PRD Intake and Gap Analysis

When the user provides a PRD (as text, file, or paste), do the following before writing a single endpoint:

### Step 1: Extract what is present

Read the PRD and extract what is already answered across these 12 categories. Mark each as
`PRESENT`, `PARTIAL`, or `MISSING`.

```
CATEGORY                        | STATUS
--------------------------------|--------
1. Actors & Roles               |
2. Permission Matrix            |
3. Entity Definitions           |
4. Field-level Detail           |
5. State Machines               |
6. User Flows & Screen States   |
7. Search / Filter / Sort Rules |
8. Side Effects & Async Ops     |
9. Error Scenarios              |
10. File / Media Handling       |
11. Timestamp & Timezone Policy |
12. API Style & Output Prefs    |
```

### Step 2: Build the gap list

For every `MISSING` or `PARTIAL` category, prepare specific, targeted questions. Do not ask vague questions.
Each question must reference the specific entity or flow it relates to. Group questions by category for clarity.

Read `/references/gap-questions.md` for the full question bank per category.

### Step 3: Present the gap list to the user

Present ALL missing/partial items in a single message. Do not generate any spec yet.

Format:

```
I've read your PRD. Before I generate the spec, I need some clarifications —
I won't assume anything so the spec is safe to build from.

## Missing Details

### Actors & Permissions
- [specific question]
- [specific question]

### Entity Fields
- [specific question]
...

Please answer what you can. For anything you're not sure about yet, just say
"TBD" and I'll flag it as an open question in the spec.
```

Do not move to Phase 2 until the user responds.

---

## Phase 2 — Spec Generation

Once all gap questions are answered (or marked TBD by the user), generate the full spec.

Use the output format the user requested. If none was specified, default to **Structured Markdown**.
Read `/references/output-formats.md` for the exact template for each format.

The spec must always contain these sections:

### 1. Overview

```
Product: [name from PRD]
API Style: [REST / GraphQL / RPC]
Auth Mechanism: [JWT / API Key / Session / None]
Base Path: /api/v1
Pagination: [cursor / offset / none]
Timestamp Format: ISO 8601 UTC
```

### 2. Actor & Permission Matrix

Reproduce the full matrix. Every role must appear. Every endpoint generated later must
reference this matrix for its auth rules.

| Action | [Role 1] | [Role 2] | [Role N] |
|--------|----------|----------|----------|
| ...    | Yes/No   | Yes/No   | Yes/No   |

### 3. Entity Definitions

For every entity:

```
Entity: [Name]
Description: [what it represents]

Fields:
| Field       | Type    | Required | Constraints          | Editable | Notes        |
|-------------|---------|----------|----------------------|----------|--------------|
| id          | string  | yes      | UUID, system-gen     | no       |              |
| created_at  | string  | yes      | ISO 8601, system-gen | no       |              |
| [field]     | [type]  | yes/no   | [constraints]        | yes/no   | [notes]      |

State Machine: [if applicable — list states and transitions]
Relationships:
  - [belongs to / has many / many-to-many] [OtherEntity]
```

### 4. Endpoints

For every endpoint, use this block format:

```
---
[METHOD] [/path/{param}]
Summary: [one line description]
Auth: [Required — Role: X, Y | Public]
Tags: [EntityName]

Path Parameters:
  - [param] (type, required) — [description]

Query Parameters:
  - [param] (type, optional/required) — [description, valid values]

Request Body: [omit for GET/DELETE]
  Content-Type: application/json
  {
    "field": type — [description, constraints]
  }

Response 200:
  {
    "field": type — [description]
  }

Response Errors:
  400 — [when this fires]
  401 — [when this fires]
  403 — [when this fires]
  404 — [when this fires]
  409 — [when this fires]
  422 — [when this fires]

Side Effects:
  - [email sent / event emitted / background job triggered — sync or async]

Business Rules:
  - [constraint enforced by this endpoint]
---
```

Grouping: Group endpoints by entity/resource. Within each group, order: LIST → GET → CREATE → UPDATE → PATCH → DELETE → state transitions → sub-resources.

### 5. Pagination Contract

Apply to all LIST endpoints:

```
# Cursor-based
Query: ?cursor=[string]&limit=[int, default 20, max 100]
Response:
{
  "data": [...],
  "pagination": {
    "next_cursor": string | null,
    "has_more": boolean
  }
}

# Offset-based
Query: ?page=[int, default 1]&per_page=[int, default 20, max 100]
Response:
{
  "data": [...],
  "pagination": {
    "total": int,
    "page": int,
    "per_page": int,
    "total_pages": int
  }
}
```

### 6. Standard Error Response Shape

```json
{
  "error": {
    "code": "SNAKE_CASE_ERROR_CODE",
    "message": "Human-readable message safe to show in UI",
    "field": "field_name | null",
    "details": {}
  }
}
```

This shape must be consistent across all endpoints. Note it once here, not per-endpoint.

### 7. File / Media Handling (if applicable)

```
Upload Endpoint: POST /uploads
Accepted Types: [list]
Max Size: [X MB]
Storage Response: { "url": string, "key": string }
Access Control: [public / signed-url / auth-required]
```

### 8. Open Questions

List every item the user marked TBD. Format:

```
| # | Question | Affects |
|---|----------|---------|
| 1 | [question] | [endpoint or entity name] |
```

These must be resolved before the spec is considered final.

### 9. Changelog

```
v0.1 — Initial spec generated from PRD dated [date]
```

---

## Endpoint Generation Rules

Follow these rules strictly when generating every endpoint:

**Naming**
- Plural nouns for resources: `/orders` not `/order`
- Max 2 levels of nesting: `/users/{id}/addresses` — never deeper
- No verbs in paths: `/orders/{id}/cancel` is allowed only for state transitions
- No framework jargon in names or descriptions

**HTTP Verbs**
- `GET` — read only, no side effects
- `POST` — create new resource or trigger action
- `PUT` — full replacement of a resource
- `PATCH` — partial update
- `DELETE` — remove resource

**Required endpoints per entity** (generate all unless PRD explicitly excludes)
- `GET /resources` — list with pagination, filter, sort
- `GET /resources/{id}` — fetch single
- `POST /resources` — create
- `PATCH /resources/{id}` — partial update
- `DELETE /resources/{id}` — delete (note soft vs hard)

**State transitions**
- Use `POST /resources/{id}/[transition-name]`
- Validate current state before allowing transition
- Document what states are valid sources for each transition

**Responses after mutation**
- `POST` → return created resource, status 201
- `PATCH` / `PUT` → return updated resource, status 200
- `DELETE` → return `{ "deleted": true }` or 204 with no body (ask user which they prefer if not specified)

---

## Tone and Format Rules

- Never emit code. No TypeScript, Python, Java, or any language-specific syntax.
- Use generic types only: `string`, `integer`, `boolean`, `array`, `object`, `enum:[val1,val2]`
- Never use framework terms: no "controller", "middleware", "resolver", "model", "migration"
- Every field in every schema must have a description — no bare field names
- Every endpoint must list ALL possible error responses, not just the happy path
- Nothing should be implied — if it's in the spec, it's explicit

---

## Reference Files

- `/references/gap-questions.md` — Full question bank for each of the 12 gap categories
- `/references/output-formats.md` — Templates for OpenAPI 3.x YAML, Postman Collection, GraphQL SDL, Markdown

Read the relevant reference file when needed during spec generation.
