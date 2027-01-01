---
title: Howard Wu — Resume
description: Technical Writer & Documentation Strategist (Mercari / Funpodium / Capgemini / Genie Networks) — Docs as Code, API Documentation, Knowledge Migration, and Self-Hosted AI Workflows
---

# Howard Wu

**Technical Writer & Documentation Strategist**  
📍 Fukuoka, Japan (Remote across Japan & Taiwan) · 🔗 [LinkedIn](https://www.linkedin.com/in/h-wu-tw/) · 💻 [GitHub](https://github.com/karst10607)

Nearly a decade of cross-border technical writing and knowledge management experience across Taiwan and Japan, specializing in turning legacy manuals, microservice APIs, and engineering workflows into **version-controlled, searchable, AI-ready documentation systems**:

- **Docs as Code & Governance**: Docusaurus, Markdown/MDX, Mermaid diagrams, CI/CD broken-link enforcement, documentation lifecycle & template governance
- **Large-Scale Knowledge Migration & API Docs**: 400+ page legacy manual modernization, core banking spec translation, 40+ microservice OpenAPI / Swagger documentation
- **AI Agents & Self-Hosted Retrieval**: MCP Server development, SQLite-vec multimodal search, Notion AI / Skills token optimization, and developer tooling

---

## Work Experience

### Mercari, Inc. — Technical Writer / Knowledge Management
*Aug 2023 – Present · Tokyo, Japan (Remote)*

- **Telemetry- & Code-Driven Doc Reconstruction (`pr-to-dd`)**: Built a bidirectional reconstruction workflow prioritizing the ~6 highest-SLA production microservices—cross-checking live traffic in **Datadog APM**, service dependencies in **Spotify Backstage**, and recent **Git PRs/Commits** to rebuild up-to-date deployed design docs and eliminate documentation drift.
- **Cross-System Knowledge Consolidation (`gdoc-to-notion`)**: Engineered AI Skills and migration pipelines to convert and structure ~120 fragmented legacy Google Docs and Confluence design documents into a single searchable Notion knowledge base.
- **AI Governance & Token Cost Optimization**: Decomposed recurring metadata reporting tasks (design-doc template baseline comparisons, document lifespan tracking, and in-house template adoption metrics) into modular reusable Skills, shifting repetitive high-token analysis to Notion AI to substantially cut manual effort and API cost.
- **Knowledge Infrastructure Modernization**: Built custom developer tooling (Chrome Extension and local sync bridge) connecting AI code editors, Notion document libraries, and GitHub so standardized Markdown templates move seamlessly across issue trackers and KM platforms.

### Funpodium — Technical Writer / Backend Team
*Jan 2020 – Jun 2022 · Taipei, Taiwan*

*Key Achievement: Standardized API documentation for high-traffic microservices.*

- **Microservice API Documentation**: Curated and maintained RESTful API documentation for **40+ microservices**, translating raw Swagger / OpenAPI specs into clear Confluence guides for both engineering and non-technical stakeholders.
- **Technical Visualization**: Distilled complex backend logic into clear system flowcharts and architecture diagrams (Draw.io), accelerating onboarding for new developers.
- **Agile Async Collaboration**: Managed ticket-based asynchronous documentation workflows in Jira to keep docs synchronized with production releases.

### Capgemini — Technical Writer / Core Banking Migration Project
*Aug 2018 – Jul 2019 · Taipei, Taiwan (Cross-border remote with Singapore & India)*

*Key Achievement: Bridged the documentation gap between legacy core banking systems and modern engineering teams.*

- **Legacy Specification Translation**: Collaborated across distributed teams in Taipei, Singapore, and India to analyze and translate **17+ volumes** of complex legacy banking functional specifications into actionable modern requirements.

### Genie Networks — Technical Writer / DDoS Detection Software Manual
*Apr 2016 – 2018 · Taipei, Taiwan*

*Key Achievement: Modernized a decade-old product manual for carrier-grade DDoS detection deployed across Japan (KDDI), Europe, and China's three major telecom operators.*

- **400-Page Manual Migration**: Migrated a **400-page** legacy Word GUI/CLI manual into a structured Confluence knowledge base supporting offline HTML and PDF delivery.
- **Cross-Functional Verification**: Subscribed to internal issue trackers to interview engineers, QA, and sales specialists, reconstructing implementation details and validating technical accuracy with the chief engineer.

---

## Core Skills

| Domain | Tools & Hands-On Experience |
| :--- | :--- |
| **Documentation & Docs as Code** | RESTful API (OpenAPI / Swagger), Docusaurus, Markdown/MDX, Mermaid, Draw.io, Confluence, Notion, GitHub Actions |
| **AI & Retrieval Systems** | Model Context Protocol (MCP), SQLite-vec, SQLite FTS5 (CJK 2-gram), Gemini API, Notion AI Skills, Hermes Agent |
| **Engineering & Automation** | Python, TypeScript / JavaScript, Chrome Extensions, Git/GitHub, Datadog APM, Spotify Backstage, Docker Compose, Caddy, Ubuntu ARM VPS |
| **Collaboration & Workflow** | Agile / Scrum, Jira, Plane, Joplin Server, Async Ticket-based Documentation |

---

## Featured Case Studies & Open-Source Portfolio

### In-Depth Architecture Case Studies
1. **[24/7 Multimodal Personal Knowledge Hub on a Single ARM VPS](/docs/case-studies/vps-sqlite-vec-hermes)**
   - Built a 3072-dim multimodal vector index (4,700+ notes, ~20,000 images & PDFs) on a single ARM VPS, saving 17 GB of disk space via read-only Postgres direct access and integrating a 24/7 Telegram AI assistant.
2. **[MCP Streamable HTTP Decoupling Spec](/docs/case-studies/mcp-streamable-http-design)** & **[Transport Architecture Notes](/blog/mcp-stdio-vs-streamable-http)**
   - Decoupled an always-on agent gateway from local/remote MCP servers with systemd, Bearer Token authentication, and zero-downtime hot restarts.
3. **[AI Agent Governance: ISO/IEC 42001, ISO 27001 & NIST AI RMF Case Study](/docs/case-studies/ai-governance-iso42001-control-matrix)**
   - GRC-as-Code reference architecture mapping implemented AI/MCP security controls to international governance frameworks with an AI System Inventory, threat boundaries, and AIIA Risk Register.

### Open-Source Tools & Public Repositories (GitHub)
- **[honoka-publish](https://github.com/karst10607/honoka-publish)** (JavaScript) — Publish and sync local Markdown files to Notion with a built-in MCP server and URL ingestion pipeline.
- **[bnosk-site](https://github.com/karst10607/bnosk-site)** (TypeScript) — This site itself: a trilingual Docs as Code portfolio built with Docusaurus v3, Mermaid, and GitHub Actions CI/CD.
- **[enex-to-obsidian](https://github.com/karst10607/enex-to-obsidian)** (Python) & **[md-convertor](https://github.com/karst10607/md-convertor)** — Knowledge migration utilities converting Evernote `.enex` exports and Confluence HTML into clean Markdown.
- **[tengu-transcriber](https://github.com/karst10607/tengu-transcriber)** (Python / Electron) — Desktop video-to-transcript application powered by OpenAI Whisper.

### Language Tech & Indie Side Projects
- **[kagi](https://github.com/karst10607/kagi)** (Kotlin) & **[SyntaxEd](https://github.com/karst10607/SyntaxEd)** (HTML) — A haptic Japanese syntax learning app (N5–N3) and an interactive syntax processing-time measurement tool.
- **[reien](https://github.com/karst10607/reien)** (HTML) — An online memorial park for beloved pets.

---

## Education & Languages

* **National Chengchi University (NCCU)** — TESOL (MA Coursework Completed) · *2013 – 2016*
* **National Chung Cheng University (CCU)** — Bachelor of Arts in Foreign Languages and Literature · *2007 – 2011*
* **Languages**:
  * **Mandarin Chinese**: Native
  * **English**: Professional Working Proficiency (primary working language)
  * **Japanese**: Everyday conversational proficiency (JLPT N4 certified in 2026; living independently in Japan)

---

## How I Help Engineering Teams

- Docs as Code portal architecture & CI/CD setup (Docusaurus / Mermaid / broken-link checks)
- Legacy knowledge base & manual modernization (Word / Confluence / Google Docs / Evernote → Markdown / Notion / Plane)
- RESTful API documentation standards, observability-backed design docs, and technical diagramming
- Lightweight self-hosted AI retrieval & custom MCP tool integration

---

## Contact

- **LinkedIn**: [linkedin.com/in/h-wu-tw](https://www.linkedin.com/in/h-wu-tw/) *(Preferred — feel free to message directly)*
- **GitHub**: [github.com/karst10607](https://github.com/karst10607)
