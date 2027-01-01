---
sidebar_position: 3
title: "AI Agent Governance: ISO/IEC 42001, ISO 27001 & NIST AI RMF Case Study"
description: Applying GRC-as-Code to a real self-hosted AI knowledge hub — AI System Inventory, Trust Boundary Threat Model, Cross-Framework Control Matrix, and AI System Impact Assessment (AIIA)
---

# AI Agent Governance Case Study: Mapping a Self-Hosted MCP System to ISO/IEC 42001, ISO 27001 & NIST AI RMF

> **Scope & Transparency Note**: This case study applies enterprise GRC frameworks (**ISO/IEC 42001:2023 AIMS**, **ISO/IEC 27001:2022 ISMS**, and **NIST AI RMF 1.0**) to my own self-hosted AI knowledge hub ([ARM VPS Multimodal KB](/docs/case-studies/vps-sqlite-vec-hermes) + [MCP Streamable HTTP](/docs/case-studies/mcp-streamable-http-design)) as a **GRC-as-Code reference architecture**. It demonstrates how engineering controls translate into auditable governance artifacts and does not represent a third-party certified management system.

Modern AI agents that combine **retrieval (RAG)**, **external cloud LLMs**, and **tool execution (MCP)** introduce risks that static checklists alone fail to catch—such as indirect prompt injection from web clips, unintended write actions in project trackers, or path traversal through local file tools.

Rather than writing static policies detached from infrastructure, this document maps **real, tested technical controls** directly to international governance standards and verifiable evidence.

---

## 1. AI System Inventory (ISO/IEC 42001 A.4 / A.6)

| Asset / Component | Role in AI Lifecycle | Trust Zone | Data Classification | Access / Permission Model |
| :--- | :--- | :--- | :--- | :--- |
| **`gemini-embedding-2`** (External API) | Multimodal vectorization (text, resized images, PDF slices) | Third-Party Cloud | Internal / Sensitive-tagged | API key via `.env` (`0600`); outbound HTTPS only |
| **`gemini-3.8-flash`** (External API) | Reasoning, vision inspection, tool orchestration | Third-Party Cloud | Internal / User Prompts | API key via `.env` (`0600`); stateless per request |
| **Hermes Agent Gateway** (`systemd`) | Messaging gateway (Telegram long polling) & tool router | Self-Hosted VPS | Internal / Session State | Single-user allowlist; **`terminal`, `execute_code`, `file` disabled** |
| **`unified-kb` MCP Server** (`Streamable HTTP`) | Hybrid vector (`sqlite-vec`) + CJK FTS5 search & image retrieval | Self-Hosted VPS (`127.0.0.1:8765`) | Internal / Read-Only Query | Loopback-only binding + constant-time `Bearer Token` |
| **`plane` MCP Server** (Official `stdio`) | Live read/write integration with self-hosted Plane tracker | Self-Hosted VPS | Internal Project Data | Scoped Personal Access Token via env var |
| **`plane-local-upload` MCP Server** (Custom `stdio`) | Local Telegram image upload to Plane attachments | Self-Hosted VPS | Ephemeral Cache (`<= 5 MB`) | Strict `realpath()` allowlist restricted to cache directory |
| **Joplin Server PostgreSQL** | Upstream source of notes, images, and PDFs | Self-Hosted VPS | Cold Archive / Mixed Sensitivity | Enforced `default_transaction_read_only = on` |

---

## 2. Trust Boundaries & Defense-in-Depth Architecture

```mermaid
flowchart TB
    subgraph Untrusted["Zone 0: External / Potentially Untrusted Inputs"]
        User["Authorized User (Telegram Allowlist)"]
        WebClip["Clipped Web Articles & PDFs\n(Indirect Prompt Injection Surface)"]
    end

    subgraph ControlPlane["Zone 1: Agent Control Plane (Least Privilege)"]
        GW["Hermes Gateway\n- Single User ID Allowlist\n- No Shell / No Code Exec / No Generic File Tool\n- Explicit Human-Approval Rule for Writes"]
    end

    subgraph ToolBoundary["Zone 2: Enforced Technical Guardrails (MCP Layer)"]
        Auth["ASGI BearerAuth Middleware\n(hmac.compare_digest + 127.0.0.1 only)"]
        PathGuard["Local Upload Guardrail\n(os.path.realpath + commonpath allowlist + 5 MB cap)"]
        PlaneMCP["Official Plane MCP\n(Explicit Instruction Only)"]
    end

    subgraph DataLayer["Zone 3: Data & Evidence Layer"]
        PG["Joplin PostgreSQL\n(Enforced Read-Only Transaction)"]
        KB["knowledge.db (SQLite WAL)\n+ Physical Slicing Option (Exclude sensitive)"]
        Git["Private Git Repo + Deploy Key\n(Immutable Change History & Secret Scan)"]
    end

    User --> GW
    WebClip -.->|"Indexed text/images"| KB
    GW -->|"Loopback + Bearer Token"| Auth --> KB
    GW -->|"Explicit write request only"| PlaneMCP
    GW -->|"Explicit attach request only"| PathGuard --> PlaneMCP
    PG -->|"Read-only sync"| KB
    Git -.->|"Auditable change control"| ToolBoundary
```

---

## 3. Cross-Framework Control Matrix

Every control below is implemented in code or infrastructure configuration and mapped to **ISO/IEC 42001:2023**, **ISO/IEC 27001:2022**, and **NIST AI RMF 1.0**:

| Control ID | Implemented Technical / Procedural Control | ISO/IEC 42001:2023 | ISO/IEC 27001:2022 | NIST AI RMF 1.0 | Verifiable Audit Evidence |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **CTL-01** | **Tool Surface Minimization**: Removed `terminal`, `execute_code`, and `file` from Telegram `platform_toolsets`. | A.6.2.6 (AI system operation & monitoring) | A.8.2 (Privileged access rights) | `MANAGE 2.2`, `GOVERN 1.4` | `~/.hermes/config.yaml` (`platform_toolsets.telegram`) |
| **CTL-02** | **Single-User Identity Allowlist**: Gateway enforces `TELEGRAM_ALLOWED_USERS` and rejects unauthorized accounts before invoking any LLM or tool. | A.6.2.2 (Requirements & access boundaries) | A.5.15 (Access control), A.8.5 (Secure auth) | `GOVERN 1.5`, `MANAGE 2.4` | `~/.hermes/.env` (key presence audit) & gateway startup logs |
| **CTL-03** | **Path-Traversal & Symlink Sandbox**: Standalone `plane-local-upload` MCP resolves `os.path.realpath()`, enforces `os.path.commonpath()` inside the cache directory, and caps uploads at 5 MB. | A.6.2.4 (Verification & validation) | A.8.28 (Secure coding) | `MEASURE 2.6`, `MANAGE 2.3` | Automated unit test log rejecting `/etc/passwd`, `../`, prefix bypass, symlinks, and `> 5 MB` files |
| **CTL-04** | **Read-Only Upstream Ingestion**: Knowledge sync reads Joplin PostgreSQL with `PGOPTIONS="-c default_transaction_read_only=on"`, preventing accidental DB corruption. | A.7.4 (Quality & integrity of data) | A.8.3 (Information access restriction) | `MAP 2.3`, `MANAGE 2.2` | `src/sync_joplin.py` connection parameters |
| **CTL-05** | **Loopback Binding & Constant-Time Auth**: `unified-kb` binds strictly to `127.0.0.1:8765` and checks `Authorization: Bearer` via `hmac.compare_digest()`. | A.6.2.5 (Deployment & operational security) | A.8.20 (Network security), A.8.24 (Cryptography) | `MANAGE 2.3` | `ss -tlnp` output + `HTTP 401` unauthenticated probe test |
| **CTL-06** | **Human-in-the-Loop Write Policy**: `SOUL.md` forbids touching Plane on routine Telegram images; write/attach actions require explicit user intent. | A.9.3 (Human oversight & intended use) | A.5.1 (Policies for info security) | `GOVERN 3.2`, `MANAGE 3.1` | `~/.hermes/SOUL.md` strict rule section |
| **CTL-07** | **Change Control & Scoped Secrets**: Custom MCP code versioned in a private Git repo using a single-repo SSH Deploy Key; `.env` & `.db` excluded via `.gitignore` and verified via regex secret scan. | A.6.2.8 (Event logging & traceability) | A.8.32 (Change management), A.5.17 (Auth info) | `GOVERN 4.1`, `MEASURE 2.11` | Git commit history, Deploy Key scope, `git grep` zero-secret check |
| **CTL-08** | **Data Classification & Physical Slicing (Multi-User Pattern)**: Sensitive notebooks tagged `sensitive`; shared bots use physically sliced SQLite files excluding sensitive records instead of relying on prompt-only filtering. | A.7.5 (Data provenance & preparation), A.5.4 (Impact mitigation) | A.5.12 (Classification of information) | `MAP 3.5`, `MANAGE 1.3` | SQL slicing policy & separate `HERMES_HOME` profile boundary |

---

## 4. AI System Impact Assessment (AIIA) & Risk Register (ISO/IEC 42001 Clause 6.1.4 / A.5)

| Risk ID | Risk Scenario | AI / Security Category | Likelihood / Impact (Before) | Implemented Mitigation | Residual Risk |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **RSK-01** | **Indirect Prompt Injection**: Malicious instructions embedded inside a clipped web article attempt to run VPS commands or exfiltrate secrets. | OWASP LLM01 / Integrity & Confidentiality | Medium / **Critical** | `CTL-01` (zero shell/file tools on Telegram) + `CTL-03` (local upload restricted to cache dir) + `CTL-06` (explicit user trigger for writes). | **Low** |
| **RSK-02** | **Unintended Tracker Pollution**: Casual images sent to Telegram for Q&A accidentally create or attach to Plane issues. | Operational / Human Oversight (A.9.3) | Medium / Medium | `CTL-06` strict behavioral policy separating vision Q&A from Plane write tools; standalone attachment MCP is never invoked automatically. | **Low** |
| **RSK-03** | **Cross-User Privacy Leakage**: Sharing one agent gateway with family/collaborators exposes private notes, sensitive financial records, or cross-session memory (`session_search`). | Privacy / Confidentiality (A.5.12) | High / **High** | `CTL-02` single-user allowlist today; documented architectural rule (`CTL-08`) requiring isolated profiles (`HERMES_HOME`) and physically sliced SQLite DBs for any secondary user. | **Low** (Controlled by architecture boundary) |
| **RSK-04** | **Model Hallucination & Misgrounding**: LLM confuses personal entities (e.g., private pet photos or internal terms) with public internet concepts and scrapes external sites. | Reliability / Accuracy (NIST `MEASURE 2.5`) | Medium / Medium | Grounding rules in `SOUL.md` forcing `unified_kb` search first, returning clickable source links (`url` + `source_url`), and visually verifying retrieved `ImageContent` before answering. | **Low–Medium** (User verifies via source links) |
| **RSK-05** | **Third-Party Model Provider Exposure**: Sending private note chunks and images to a cloud LLM/embedding API. | Third-Party Risk (ISO 42001 A.10) | Medium / Medium | Paid API tier with controlled retention; ability to exclude `sensitive` notebooks before embedding; image downscaling (`<= 1536px`); modular embedder design allowing future swap to local/self-hosted models. | **Medium** (Accepted & documented) |

---

## 5. From Docs as Code to Compliance as Code

This project reinforces a core principle for modern Technical GRC teams: **governance only scales when controls and evidence live alongside engineering workflows**.

- **Versioned Controls**: Infrastructure configs, MCP servers, and documentation live in Git so every change has an author, timestamp, and rollback path.
- **Automated Verification Gates**: Security unit tests (path-traversal checks), secret scans, and Docusaurus CI broken-link checks run automatically instead of relying on manual spreadsheet attestations.
- **Human-Readable Policy Bridge**: Translating technical controls into clear ISO 42001 / ISO 27001 / NIST AI RMF tables lets engineers, auditors, and leadership share a single source of truth.
