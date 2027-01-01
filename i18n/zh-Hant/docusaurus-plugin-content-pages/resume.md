---
title: Howard Wu — 個人履歷
description: Technical Writer & Documentation Strategist（Mercari / Funpodium / Capgemini / Genie Networks）— Docs as Code、API 文件、知識遷移與自架 AI 工作流
---

# Howard Wu

**Technical Writer & Documentation Strategist**  
📍 Fukuoka, Japan（台日遠端協作） · 🔗 [LinkedIn](https://www.linkedin.com/in/h-wu-tw/) · 💻 [GitHub](https://github.com/karst10607)

跨台灣與日本近十年技術文件與知識管理實務經驗，專注於將龐雜的傳統系統、微服務 API 與團隊工作流轉化為**可版本控管、可檢索、可由 AI 協作的現代文件體系**：

- **Docs as Code & 文件治理**：Docusaurus、Markdown/MDX、Mermaid、CI/CD 斷鏈檢查、文件生命週期與模板規範
- **大型知識庫遷移與 API 文件**：400+ 頁傳統手冊現代化、核心銀行規格拆解、40+ 微服務 OpenAPI / Swagger 文件化
- **AI Agent 與自架知識工作流**：MCP Server 開發、SQLite-vec 多模態檢索、Notion AI / Skills 成本優化與自動化工具

---

## 工作經歷（Work Experience）

### Mercari, Inc. — Technical Writer / Knowledge Management
*Aug 2023 – Present · Tokyo, Japan（Remote）*

- **可觀測性與程式碼雙向重建設計文件（`pr-to-dd`）**：採風險與服務等級（SLA）優先策略，針對約 6 個最高等級核心生產微服務，結合 **Datadog APM** 線上活流量、**Spotify Backstage** 服務相依性與 **Git PR/Commit** 反向重建最新部署設計文件，消除核心服務的文件漂移（Documentation Drift）。
- **跨系統遺留設計文件統一入庫（`gdoc-to-notion`）**：設計 AI Skills 與自動化遷移管線，將散落於過時 Google Docs 與 Confluence 的約 120 份設計文件批次轉換並結構化整合進單一可檢索的 Notion 知識庫。
- **AI 文件治理與 Token 成本優化**：針對定期產出的文件治理報表（設計文件模板基線比對、文件生命週期追蹤、內部模板採用率等高耗時／高 Token 盤點作業），拆解並重構為模組化 Skills，成功將重複性分析工作分流至 Notion AI，大幅降低人工與 Token 成本。
- **知識基礎設施現代化**：自主開發工具鏈（Chrome Extension 與本地同步橋接器），串接 AI 編輯器、Notion 文件庫與 GitHub，讓標準化 Markdown 模板可跨 Issue Tracker 與各類知識管理系統無縫流轉。

### Funpodium — Technical Writer / Backend Team
*Jan 2020 – Jun 2022 · Taipei, Taiwan*

*代表成果：建立高流量微服務架構的標準化 API 文件體系。*

- **微服務 API 文件策展**：維護超過 **40+ 個微服務**的 RESTful API 文件，將原始 Swagger / OpenAPI 規格轉譯為工程師與非技術利害關係人皆可快速上手的 Confluence 指南。
- **技術視覺化**：將複雜後端程式碼邏輯轉化為清晰的系統流程圖與架構圖（Draw.io），有效縮短新進開發人員的 Onboarding 時間。
- **敏捷非同步協作**：以 Jira 票據化流程管理文件需求與審查，確保開發迭代與文件更新保持同步。

### Capgemini — Technical Writer / Core Banking Migration Project
*Aug 2018 – Jul 2019 · Taipei, Taiwan（跨新加坡與印度遠端協作）*

*代表成果：彌合傳統核心銀行系統與現代開發團隊之間的文件落差。*

- **跨國大型規格轉譯**：與台北、新加坡及印度遠端團隊協作，系統性解析並轉譯超過 **17 冊**複雜傳統銀行功能規格書，重構為現代開發團隊可直接執行的需求文件。

### Genie Networks — Technical Writer / DDoS Detection Software Manual
*Apr 2016 – 2018 · Taipei, Taiwan*

*代表成果：將跨國電信級 DDoS 偵測產品（部署於日本 KDDI、歐洲與中國三大電信商）的十年傳統手冊全面現代化。*

- **400 頁傳統手冊遷移**：主導將累積十年、達 **400 頁的 Word GUI/CLI 手冊**重構並遷移至 Confluence，同時支援離線 HTML 與 PDF 交付。
- **跨職能技術訪談與複核**：透過訂閱內部 Issue 系統主動追蹤變更，與工程師、QA 與業務訪談重建實務技術細節，並與首席工程師驗證定稿。

---

## 核心技術棧（Skills）

| 領域 | 工具與實戰經驗 |
| :--- | :--- |
| **Documentation & Docs as Code** | RESTful API (OpenAPI / Swagger), Docusaurus, Markdown/MDX, Mermaid, Draw.io, Confluence, Notion, GitHub Actions |
| **AI & Retrieval Systems** | Model Context Protocol (MCP), SQLite-vec, SQLite FTS5 (CJK 2-gram), Gemini API, Notion AI Skills, Hermes Agent |
| **Engineering & Automation** | Python, TypeScript / JavaScript, Chrome Extension, Git/GitHub, Datadog APM, Spotify Backstage, Docker Compose, Caddy, Ubuntu ARM VPS |
| **Collaboration & Workflow** | Agile / Scrum, Jira, Plane, Joplin Server, Async Ticket-based Documentation |

---

## 精選架構案例與開源作品（Portfolio & Public Repos）

### 深度架構文件（站內案例）
1. **[Oracle ARM VPS 多模態知識庫與 24H AI 助理系統](/docs/case-studies/vps-sqlite-vec-hermes)**
   - 以單台免費層級 ARM VPS 建置 3072 維多模態向量檢索（4,700+ 筆記、~20,000 張圖片與 PDF），透過 Postgres 唯讀直連省下 17 GB 磁碟並整合 Telegram AI 助理。
2. **[MCP Streamable HTTP 解耦設計規格](/docs/case-studies/mcp-streamable-http-design)** ／ **[傳輸架構實戰筆記](/blog/mcp-stdio-vs-streamable-http)**
   - 將常駐 Agent Gateway 與本機／遠端 MCP Server 解耦，搭配 systemd、Bearer Token 與熱更新架構。
3. **[AI Agent 治理實戰：ISO/IEC 42001 / ISO 27001 / NIST AI RMF 控制矩陣](/docs/case-studies/ai-governance-iso42001-control-matrix)**
   - 以 GRC-as-Code 方式將自架 AI / MCP 技術護欄對映至國際治理框架，附完整 AI 系統盤點清冊、信任邊界圖與 AIIA 風險登記簿。

### 開源工具與代表專案（GitHub）
- **[honoka-publish](https://github.com/karst10607/honoka-publish)**（JavaScript）— 本地 Markdown 發布與同步至 Notion，內建 MCP Server 與自動化 URL 擷取管線。
- **[bnosk-site](https://github.com/karst10607/bnosk-site)**（TypeScript）— 本站本身：以 Docusaurus v3 + Mermaid + GitHub Actions 建構的 Docs as Code 示範站。
- **[enex-to-obsidian](https://github.com/karst10607/enex-to-obsidian)**（Python）& **[md-convertor](https://github.com/karst10607/md-convertor)** — 知識庫格式遷移工具鏈（Evernote `.enex` 與 Confluence HTML 批次轉換為 Markdown）。
- **[tengu-transcriber](https://github.com/karst10607/tengu-transcriber)**（Python / Electron）— 結合 OpenAI Whisper 的桌面端影音轉逐字稿工具。

### 語言科技與獨立 Side Projects
- **[kagi](https://github.com/karst10607/kagi)**（Kotlin）& **[SyntaxEd](https://github.com/karst10607/SyntaxEd)**（HTML）— 日語 N5–N3 語法觸覺學習 App，以及量化自然語言語法處理速度的互動實驗工具。
- **[reien](https://github.com/karst10607/reien)**（HTML）— 為摯愛寵物打造的線上紀念公園。

---

## 學歷與語言能力（Education & Languages）

* **國立政治大學（NCCU）** — 英語教學碩士班（TESOL, MA Coursework Completed）· *2013 – 2016*
* **國立中正大學（CCU）** — 外國語文學系學士（BA in Foreign Languages and Literature）· *2007 – 2011*
* **語言能力**：
  * **中文（繁體）**：母語
  * **英文**：專業工作流利（主要工作語言）
  * **日文**：日常溝通流暢（2026 取得 JLPT N4，旅居日本獨立處理生活與行政事務）

---

## 核心專長與團隊價值

- 技術文件站建置與 Docs as Code 流程導入（Docusaurus / Mermaid / CI 斷鏈檢查）
- 企業知識庫與傳統文件現代化遷移（Word / Confluence / Google Docs / Evernote → Markdown / Notion / Plane）
- API 文件規範設計、可觀測性驅動的設計文件重建與架構視覺化
- 輕量自架 AI 知識檢索與 MCP 工具客製化整合

---

## 聯絡方式

- **LinkedIn**：[linkedin.com/in/h-wu-tw](https://www.linkedin.com/in/h-wu-tw/)（最推薦，歡迎直接傳訊）
- **GitHub**：[github.com/karst10607](https://github.com/karst10607)
