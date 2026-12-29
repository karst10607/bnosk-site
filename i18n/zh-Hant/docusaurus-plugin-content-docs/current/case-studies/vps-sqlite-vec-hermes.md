---
sidebar_position: 1
title: ARM VPS 多模態知識庫與 24H AI 助理架構
description: 以 SQLite-vec 3072 維、Joplin Server Postgres 唯讀直連、MCP 與 Hermes Agent 在單台 ARM VPS 建置個人知識總部
---

# 單台 ARM VPS 打造 24H 多模態個人知識庫（SQLite-vec + Joplin + Hermes）

## 1. 背景與痛點

在跨多台電腦（macOS / Linux / Windows）與手機的日常工作流中，傳統筆記軟體與專案管理工具常面臨三個斷裂：

1. **搜尋能力不足**：筆記軟體對中文斷詞與圖片內文字（OCR / 視覺語意）檢索能力有限，也無法跨語系（例如用繁體中文查英文長文或日文 PDF）。
2. **冷熱資料混雜**：把數千篇歷史剪藏全部塞進專案管理工具（如 Plane）會製造龐大噪音，但留在靜態筆記庫又缺乏任務狀態追蹤。
3. **跨裝置與關機斷線**：如果把向量庫與 AI 代理跑在個人筆電或桌機上，電腦一關機或出門，手機就完全無法查詢最新資料。

### 核心解法：冷熱分離 + 單一 24H 雲端總部

- **Joplin（冷資料倉）**：保留完整的歷史筆記、圖片與 PDF 歸檔。
- **Plane（熱工作台）**：存放進行中的專案任務（Work Items）與專案文件（Pages），供 AI 撿單與更新進度。
- **Oracle Cloud ARM VPS（2 OCPU / 12 GB RAM）**：將向量資料庫（`SQLite-vec` + `FTS5`）、增量同步排程與 24H Telegram AI 助理（`Hermes Agent`）集中在同一台 VPS 上，讓所有個人電腦與手機退居純客戶端。

---

## 2. 系統架構圖

```mermaid
flowchart TB
    subgraph Clients["多裝置客戶端（Mac / Linux / Win10 / 手機）"]
        JApp["Joplin App（正常同步）"]
        TG["Telegram（24H 隨身問答與看圖）"]
        IDE["桌面 AI 開發環境（深度寫碼與改檔）"]
    end

    subgraph VPS["Oracle Cloud ARM64 VPS（Ubuntu 24.04, 2 OCPU / 12GB）"]
        Caddy["Caddy（Auto HTTPS + /open/ 跳轉頁）"]
        JServer["Joplin Server + PostgreSQL"]
        Plane["Plane（Work Items + Pages）"]

        subgraph UKB["unified-kb 檢索引擎"]
            Cron["每 30 分鐘增量同步（flock 防重入）"]
            DB["knowledge.db（SQLite WAL + vec0 3072d + CJK FTS5）"]
            MCP["MCP Server（unified_search / get_document / get_images）"]
        end

        Hermes["Hermes Agent（systemd 常駐，無 Shell 沙盒策略）"]
    end

    subgraph Cloud["Google AI Studio"]
        GemEmbed["gemini-embedding-2（3072 維多模態）"]
        GemLLM["gemini-3.8-flash（推理與看圖）"]
    end

    JApp -->|"HTTPS 同步"| Caddy
    Caddy --> JServer
    JServer -->|"唯讀讀取（零重複 17GB）"| Cron
    Plane -->|"本機 REST API"| Cron
    Cron -->|"50 筆批次 / 圖片縮邊 / PDF 6 頁切塊"| GemEmbed
    Cron -->|"SHA-256 增量寫入"| DB
    DB --> MCP

    TG <-->|"Long Polling（免開入站 Port）"| Hermes
    Hermes <--> GemLLM
    Hermes -->|"MCP stdio / HTTP"| MCP
    Hermes -.->|"Plane MCP（開單/更新）"| Plane
    IDE -.->|"加密遠端 MCP（Tailscale / HTTPS）"| MCP
```

---

## 3. 實際落地的 6 個關鍵工程設計（與避開的坑）

### 設計 1：直連唯讀 Joplin Server PostgreSQL，省下 17 GB 磁碟與密碼維護
最初計畫在 VPS 另裝無頭版 Joplin CLI 進行同步，但實測發現兩大問題：
- 會在同台 VPS 上把 ~17 GB 的圖片與附件再複製一份。
- 需額外維護客戶端同步密碼與版本相容性（如 Note Lock 遷移檢查）。

改為直接以 **`default_transaction_read_only = on`** 唯讀查詢同機的 Joplin Server PostgreSQL（`items` 表中筆記與中繼資料為結構化 JSON，二進位附件則依需按單筆 `.resource/<id>` 讀取），達成：
- **零密碼、零客戶端同步開銷、省下 17 GB 硬碟**。
- **增量同步僅比對時間戳與檔案大小**，未變更的近兩萬張圖片完全不搬動位元組，每次檢查耗時低於 0.1 秒。

### 設計 2：SQLite FTS5 中英日 2-gram 分詞 + `sqlite-vec` 預過濾
- SQLite 內建 `unicode61` 靠空白斷詞會漏掉無空白中文詞，而 `trigram` 會漏掉 2 字中文詞（例如「福岡」「報稅」）。透過輕量 Python 混合分詞器（保留英文單字、CJK 連續字元展開為重疊 2-gram）搭配 **RRF（Reciprocal Rank Fusion）**，零額外 C 擴充即可在 ARM64 精準混搜中英日文。
- 當文字塊（~2.5 萬筆）遠多於圖片塊時，單純做「全域 KNN 再後過濾」會讓圖片檢索被文字擠出前段。改用 `sqlite-vec` 原生預過濾語法 `AND rowid IN (SELECT id FROM chunks WHERE modality = ?)` 後，單模態圖片搜尋 100% 精準命中。

### 設計 3：多模態批次嵌入與 PDF 雜湊穩定化
- **50 倍文字加速**：使用多筆 `types.Content` 打包呼叫 `gemini-embedding-2`（每批 50 塊，並保留單筆退避容錯），4,700+ 篇筆記（約 2.5 萬塊）在數分鐘內完成 3072 維全量建立。
- **圖片頻寬最佳化**：過濾 `< 10 KB` 圖示後，於記憶體內以 Pillow 等比縮放長邊至 `<= 1536px` 再送出，省下約 80% 上傳流量且不損 OCR 與視覺語意精準度。
- **PDF 雜湊坑**：動態切頁後的暫存 PDF 位元組內含每次不同的時間戳，會導致重複計費；改以原始 PDF 檔案指紋搭配頁碼區間做 SHA-256 雜湊，重跑即 100% 跳過。

### 設計 4：Telegram 最小權限硬化（移除 Shell / 程式碼執行）
由於這台 VPS 同時承載正式的 Joplin 與 Plane 資料庫，我們刻意將 Telegram 介面的 `platform_toolsets` 限縮為純查詢與助理工具（`web`、`vision`、`memory`、`cronjob` + 受控 MCP），**徹底移除 `terminal`、`execute_code` 與 `file`**，從根源杜絕 AI 誤執行指令或間接 Prompt Injection 危及主機。

### 設計 5：透過 MCP `ImageContent` 在 Telegram 直接看原圖
行動端 Telegram 內建瀏覽器對 `joplin://` 自訂協定跳轉經常漏接參數。我們在 MCP Server 新增 `get_images(resource_ids)` 工具（單次上限 4 張防洗版），直接回傳標準 MCP `ImageContent`：
1. Hermes 自動將圖片寫入快取並交給多模態模型視覺確認內容。
2. 回覆時透過 `MEDIA:<path>` 由 Telegram 原生發送清晰原圖至聊天室，並同時提供 `https://notes.example.com/open/<id>` 中轉連結與原始剪藏網址（`source_url`）。

### 設計 6：單次嵌入 + 物理切片分權（未來多等級 Bot 擴充）
針對未來若需開放家人或合作夥伴使用的共用 Bot，與其只靠 Prompt 限制隱私，利用 SQLite 單檔特性可直接做**物理分庫切片**：
- 主庫 `knowledge.db` 僅支付一次 Embedding 費用。
- 排程以 SQL 將白名單筆記本（且排除 `sensitive` 標籤）連同已算好的向量在 1 秒內複製成獨立 `family.db`，掛載給不同等級的 Telegram Bot，達到零額外 API 費用與 100% 物理隔離。

---

## 4. 實測規模與資源消耗

| 指標 | 實測數據 |
| :--- | :--- |
| **總索引量** | 46,385 chunks（4,744 篇文字 + 19,695 張圖片 + 1,965 個 PDF 區塊） |
| **向量維度** | 3072 維（`gemini-embedding-2`） |
| **單檔資料庫大小** | ~790 MB（SQLite WAL 模式） |
| **VPS 可用記憶體餘裕** | ~5.0 GiB / 11 GiB（同機共跑 Plane + Joplin Server + Hermes + unified-kb） |
| **日常增量同步耗時** | 無變更時 < 0.1 秒，零 API 扣費 |
