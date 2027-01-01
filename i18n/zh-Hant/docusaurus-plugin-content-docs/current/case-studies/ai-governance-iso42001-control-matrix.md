---
sidebar_position: 3
title: "AI Agent 治理實戰：對照 ISO/IEC 42001、ISO 27001 與 NIST AI RMF 控制矩陣"
description: 將 GRC-as-Code 套用在自架 AI 知識庫系統 — AI 系統盤點清冊、信任邊界威脅模型、跨框架控制矩陣與 AI 系統影響評估（AIIA）
---

# AI Agent 治理實戰：將自架 MCP 系統對映至 ISO/IEC 42001、ISO 27001 與 NIST AI RMF

> **範疇與透明聲明**：本案例將企業級 GRC 框架（**ISO/IEC 42001:2023 AIMS**、**ISO/IEC 27001:2022 ISMS** 與 **NIST AI RMF 1.0**）實際套用於我自架的個人 AI 知識庫系統（[ARM VPS 多模態知識庫](/docs/case-studies/vps-sqlite-vec-hermes) 與 [MCP Streamable HTTP 設計規格](/docs/case-studies/mcp-streamable-http-design)），作為 **GRC-as-Code 參考實作架構**。本文件旨在展示如何把真實工程控制轉化為可稽核的治理交付物，並非代表已取得第三方 ISO 認證。

當現代 AI Agent 同時結合**檢索增強（RAG）**、**外部雲端 LLM** 與**外部工具執行（MCP）**時，傳統靜態紙本檢核表難以覆蓋新型風險——例如網頁剪藏夾帶的間接 Prompt Injection、誤觸專案管理工具寫入、或透過本機檔案工具發動路徑穿越攻擊。

本文件不空談條文，而是直接把**已實作且經過自動化測試的技術控制**，對映至國際標準條文與可驗證的稽核證據（Evidence）。

---

## 1. AI 系統盤點清冊（AI System Inventory — ISO/IEC 42001 A.4 / A.6）

| 資產／元件 | 在 AI 生命週期中的角色 | 信任區域 | 資料分級 | 存取與權限模型 |
| :--- | :--- | :--- | :--- | :--- |
| **`gemini-embedding-2`**（外部 API） | 多模態向量化（文字、縮圖、PDF 切塊） | 第三方雲端 | 內部／含敏感標籤 | `.env`（`0600`）管理金鑰，僅單向 HTTPS 外連 |
| **`gemini-3.8-flash`**（外部 API） | 推論、視覺辨識、工具調度 | 第三方雲端 | 內部／使用者提示 | `.env`（`0600`）管理金鑰，單次無狀態請求 |
| **Hermes Agent Gateway**（`systemd`） | Telegram 訊息閘道（Long Polling）與工具路由 | 自架 VPS | 內部／對話狀態 | 單一使用者白名單；**已完全移除 `terminal`、`execute_code`、`file`** |
| **`unified-kb` MCP Server**（`Streamable HTTP`） | 向量（`sqlite-vec`）＋中文 2-gram FTS5 混合檢索與取圖 | 自架 VPS（`127.0.0.1:8765`） | 內部／唯讀查詢 | 僅監聽本機迴圈＋常數時間比對 `Bearer Token` |
| **`plane` MCP Server**（官方 `stdio`） | 串接自架 Plane 專案工具即時讀寫 | 自架 VPS | 內部專案資料 | 透過環境變數帶入專屬 Personal Access Token |
| **`plane-local-upload` MCP Server**（自建 `stdio`） | 將 Telegram 本機快取圖上傳為 Plane 附件 | 自架 VPS | 暫存快取（`<= 5 MB`） | 嚴格 `realpath()` 白名單，僅允許讀取快取目錄 |
| **Joplin Server PostgreSQL** | 筆記、圖片與 PDF 的上游原始資料庫 | 自架 VPS | 冷資料倉／混合敏感度 | 強制 `default_transaction_read_only = on` |

---

## 2. 信任邊界與縱深防禦架構圖

```mermaid
flowchart TB
    subgraph Untrusted["Zone 0：外部／潛在不可信輸入"]
        User["已授權使用者（Telegram 白名單）"]
        WebClip["剪藏網頁文章與 PDF\n（間接 Prompt Injection 攻擊面）"]
    end

    subgraph ControlPlane["Zone 1：Agent 控制平面（最小權限）"]
        GW["Hermes Gateway\n- 單一 User ID 白名單\n- 移除 Shell / 程式碼執行 / 通用讀檔工具\n- 明確人工指令才允許寫入外部系統"]
    end

    subgraph ToolBoundary["Zone 2：強制技術護欄（MCP 層）"]
        Auth["ASGI BearerAuth 中介層\n(hmac.compare_digest + 僅綁 127.0.0.1)"]
        PathGuard["本機上傳白名單防護\n(os.path.realpath + commonpath 限制 + 5 MB 上限)"]
        PlaneMCP["官方 Plane MCP\n（僅於明確指令時呼叫）"]
    end

    subgraph DataLayer["Zone 3：資料與稽核證據層"]
        PG["Joplin PostgreSQL\n（強制唯讀交易模式）"]
        KB["knowledge.db (SQLite WAL)\n+ 物理切片分庫（排除 sensitive）"]
        Git["私人 Git Repo + 單一 Repo Deploy Key\n（不可竄改變更紀錄與密鑰掃描）"]
    end

    User --> GW
    WebClip -.->|"索引後文字／圖片"| KB
    GW -->|"本機迴圈 + Bearer Token"| Auth --> KB
    GW -->|"僅於明確開單／更新時"| PlaneMCP
    GW -->|"僅於明確附圖指令時"| PathGuard --> PlaneMCP
    PG -->|"唯讀同步"| KB
    Git -.->|"可稽核變更控管"| ToolBoundary
```

---

## 3. 跨框架控制矩陣（Cross-Framework Control Matrix）

下列每項控制皆已落實於程式碼或伺服器組態，並直接對映至 **ISO/IEC 42001:2023**、**ISO/IEC 27001:2022** 與 **NIST AI RMF 1.0**：

| 控制編號 | 已實作之技術／程序控制 | ISO/IEC 42001:2023 | ISO/IEC 27001:2022 | NIST AI RMF 1.0 | 可驗證之稽核證據（Evidence） |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **CTL-01** | **工具攻擊面最小化**：將 `terminal`、`execute_code` 與 `file` 從 Telegram `platform_toolsets` 完全移除。 | A.6.2.6（AI 系統營運與監控） | A.8.2（特權存取權限） | `MANAGE 2.2`, `GOVERN 1.4` | `~/.hermes/config.yaml`（`platform_toolsets.telegram`） |
| **CTL-02** | **單一身分白名單**：閘道層強制檢查 `TELEGRAM_ALLOWED_USERS`，未授權帳號在觸及 LLM 與工具前即遭攔截。 | A.6.2.2（需求與存取邊界） | A.5.15（存取控制）、A.8.5（安全認證） | `GOVERN 1.5`, `MANAGE 2.4` | `~/.hermes/.env` 設定稽核與閘道啟動日誌 |
| **CTL-03** | **路徑穿越與符號連結沙箱**：獨立 `plane-local-upload` MCP 強制執行 `os.path.realpath()` 與 `os.path.commonpath()` 鎖死於快取目錄，並限制單檔上限 5 MB。 | A.6.2.4（驗證與確認） | A.8.28（安全程式設計） | `MEASURE 2.6`, `MANAGE 2.3` | 自動化單元測試紀錄（拒絕 `/etc/passwd`、`../`、前綴繞過、symlink 與 `> 5 MB` 檔案） |
| **CTL-04** | **上游資料庫強制唯讀**：同步腳本以 `PGOPTIONS="-c default_transaction_read_only=on"` 讀取 Joplin Postgres，從資料庫層杜絕誤寫或破壞原庫。 | A.7.4（資料品質與完整性） | A.8.3（資訊存取限制） | `MAP 2.3`, `MANAGE 2.2` | `src/sync_joplin.py` 連線參數設定 |
| **CTL-05** | **本機迴圈綁定與常數時間驗證**：`unified-kb` 僅綁定 `127.0.0.1:8765`，並以 `hmac.compare_digest()` 驗證 Bearer Token。 | A.6.2.5（部署與營運安全） | A.8.20（網路安全）、A.8.24（密碼學使用） | `MANAGE 2.3` | `ss -tlnp` 監聽驗證＋未帶憑證 `HTTP 401` 實測紀錄 |
| **CTL-06** | **人為監督（Human-in-the-Loop）寫入守則**：`SOUL.md` 明確禁止日常傳圖觸碰 Plane，僅於使用者明確指示開單或附圖時才執行寫入。 | A.9.3（人為監督與預期用途） | A.5.1（資訊安全政策） | `GOVERN 3.2`, `MANAGE 3.1` | `~/.hermes/SOUL.md` 嚴格規則區段 |
| **CTL-07** | **變更控管與最小權限金鑰**：自建 MCP 程式碼納入私人 Git Repo，VPS 僅配置「單一 Repo 專用 SSH Deploy Key」；`.env` 與 `.db` 以 `.gitignore` 排除並通過密鑰正則掃描。 | A.6.2.8（事件日誌與可追溯性） | A.8.32（變更管理）、A.5.17（認證資訊） | `GOVERN 4.1`, `MEASURE 2.11` | Git 提交紀錄、Deploy Key 權限範圍、`git grep` 零密鑰掃描結果 |
| **CTL-08** | **資料分級與物理切片（多人擴充規範）**：敏感筆記標註 `sensitive` 標籤；若未來開放共用 Bot，不靠 Prompt 攔截，而是以獨立 `HERMES_HOME` 與物理切片 SQLite 檔案完全隔離。 | A.7.5（資料來源與前處理）、A.5.4（衝擊緩解） | A.5.12（資訊分類） | `MAP 3.5`, `MANAGE 1.3` | SQL 切片規範與獨立 Profile 隔離設計 |

---

## 4. AI 系統影響評估（AIIA）與風險登記簿（ISO/IEC 42001 Clause 6.1.4 / A.5）

| 風險編號 | 風險情境 | 風險類別 | 緩解前（可能性／衝擊） | 已實作緩解措施 | 殘餘風險 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **RSK-01** | **間接 Prompt Injection**：網頁剪藏內暗藏惡意指令，企圖在 VPS 執行系統命令或竊取伺服器機密檔。 | OWASP LLM01／機密性與完整性 | 中／**極高** | `CTL-01`（移除 Shell 與通用讀檔工具）＋`CTL-03`（上傳工具鎖死於快取目錄）＋`CTL-06`（寫入需明確人工指令）。 | **低** |
| **RSK-02** | **誤寫專案追蹤系統**：日常在 Telegram 傳圖詢問內容時，AI 誤判並自動在 Plane 建單或上傳附件。 | 營運／人為監督（A.9.3） | 中／中 | `CTL-06` 明確切分視覺問答與 Plane 寫入流程，附圖工具絕不自動觸發。 | **低** |
| **RSK-03** | **多人共用導致隱私互串**：多人共用同一閘道實例時，敏感帳務筆記或跨對話記憶（`session_search`）外洩給他人。 | 隱私／機密性（A.5.12） | 高／**高** | 現階段以 `CTL-02` 鎖定單一使用者；明訂多人擴充一律採 `CTL-08`（獨立 `HERMES_HOME` ＋ 物理切片分庫）。 | **低**（受架構邊界控管） |
| **RSK-04** | **模型幻覺與語境錯置**：LLM 將個人專屬實體（如私人照片或專有名詞）誤認為公開網路角色並抓取錯誤外部資訊。 | 可靠性／準確度（NIST `MEASURE 2.5`） | 中／中 | 在 `SOUL.md` 強制優先檢索 `unified_kb`、回覆必附原始來源連結（`url` + `source_url`），並先以多模態模型目視確認回傳原圖。 | **低～中**（使用者可透過原始連結複核） |
| **RSK-05** | **第三方模型供應商外送風險**：將個人筆記片段與圖片送往雲端 Embedding / LLM API。 | 第三方供應商風險（ISO 42001 A.10） | 中／中 | 使用付費 API 方案控制資料留存策略；支援排除 `sensitive` 標籤筆記；圖片先縮邊（`<= 1536px`）；模組化嵌入介面保留未來切換本地模型之彈性。 | **中**（已評估並接受） |

---

## 5. 從 Docs as Code 邁向 Compliance as Code

現代 Technical GRC 團隊的核心共識是：**只有當控制項與稽核證據直接長在工程日常工作流裡，治理才能真正落地並擴展。**

- **可版本控管的控制項**：基礎設施設定、MCP 程式碼與政策文件全部進 Git，每一次改動都有責任人、時間戳與一鍵回滾能力。
- **自動化驗證閘門**：路徑穿越單元測試、密鑰掃描與 Docusaurus CI 零斷鏈檢查自動執行，取代過時且易錯的手動 Excel 稽核表。
- **工程與稽核的共同語言**：透過 ISO 42001 / ISO 27001 / NIST AI RMF 控制矩陣，讓工程師、稽核人員與管理層站在同一份 Single Source of Truth 上溝通。
