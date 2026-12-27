---
slug: mcp-stdio-vs-streamable-http
title: MCP 實戰筆記：從 stdio 走向 Streamable HTTP，解決常駐 Agent 重啟與跨裝置加密連線
authors: [koto]
tags: [mcp, ai-infra, docs-as-code]
date: 2026-12-27
---

在把自建的 `SQLite-vec` 多模態知識庫（`unified-kb`）掛上 VPS 常駐 AI 助理（Hermes Agent）的過程中，我遇到了一個很實際的維運問題：**每當我微調知識庫程式或新增一個 MCP 工具，就必須重啟整個 Telegram Gateway，等上數十秒優雅重連。**

這篇文章整理 `stdio` 與 `Streamable HTTP` 兩種 MCP 傳輸架構的差異、何時該解耦、安全加密怎麼做，以及為什麼有些改動依然需要開新對話（`/new`）。

{/* truncate */}

## 1. 兩種 MCP 傳輸模式對比

```mermaid
flowchart LR
    subgraph ModeA["模式 A：stdio（子行程緊耦合）"]
        GW1["Hermes Gateway"] -->|"stdin / stdout 管線"| Py1["unified-kb 子行程"]
    end

    subgraph ModeB["模式 B：Streamable HTTP（獨立常駐服務）"]
        GW2["Hermes Gateway"] -->|"127.0.0.1:8765/mcp"| Svc["unified-kb 獨立服務（systemd/Docker）"]
        PC["遠端電腦 Antigravity"] -->|"Tailscale 或 Caddy HTTPS + Bearer Token"| Svc
    end
```

| 比較維度 | `stdio`（預設本機模式） | `Streamable HTTP`（獨立服務模式） |
| :--- | :--- | :--- |
| **部署複雜度** | 極低（免管 Port 與驗證，由宿主 Agent 自動拉起） | 中等（需以 `systemd` 或 Docker 常駐並加上驗證中介層） |
| **改程式熱更新** | 改了 `.py` 必須重啟宿主 Gateway 才會重載子行程 | **1 秒重啟 `unified-kb` 即可，Telegram Gateway 完全不斷線** |
| **多客戶端共享** | 僅限單一宿主使用 | **同台 VPS 的 Hermes + 多台電腦的 IDE Agent 共用同一服務** |
| **網路安全邊界** | 純本機管線，零網路曝險 | 必須綁定本機 / Tailscale 私有網段，或透過 Caddy HTTPS + 強制 `Bearer Token` |

---

## 2. 為什麼改了程式後，有時還是要在 Telegram 傳 `/new`？

即便把 `unified-kb` 解耦成獨立的 `Streamable HTTP` 服務，開發與日常維運仍有兩種完全不同的邊界：

```mermaid
sequenceDiagram
    participant U as 使用者（Telegram）
    participant H as Hermes Session
    participant M as unified-kb（Streamable HTTP）

    Note over H,M: 情境 1：修改內部搜尋演算法或同步新筆記
    M-->>M: 1 秒重啟或背景寫入 knowledge.db
    U->>H: 在舊對話繼續提問（免 /new）
    H->>M: 呼叫既有的 unified_search
    M-->>H: 立刻回傳新版檢索結果

    Note over H,M: 情境 2：新增全新工具名稱 / 修改 SOUL.md / 換預設模型
    U->>H: 傳送 /new 建立乾淨 Session
    H->>M: 重新握手載入最新工具清單（如新增 get_images）
```

1. **不需要 `/new` 的情況**：資料增量同步（每 30 分鐘寫入新筆記與圖片）、修正搜尋過濾邏輯、微調圖片縮放品質——只要 MCP 服務重啟，舊對話立刻吃到最新行為。
2. **需要 `/new` 的情況**：新增或刪除工具介面（例如新增 `get_images`）、修改 `SOUL.md` 行為守則、或舊對話上下文裡 LLM 已經留下過時的錯誤結論。

---

## 3. 遠端加密接法的實務建議

如果要讓多台電腦上的 IDE Agent 也能安全共用 VPS 上這份 `Streamable HTTP` 知識庫，切忌直接把無驗證的 HTTP Port 裸露到公網，推薦兩種標準方案：

1. **Tailscale 私有網段（Split Tunnel）+ Bearer Token**：
   - VPS 防火牆無須開任何對外 Port，外部掃描器看不到服務。
   - 預設僅 `100.x.y.z` 私有網段走加密通道，不影響個人電腦的日常上網速度與外網連線。
2. **Caddy 自動 HTTPS + 強制 Bearer Token**：
   - 若不想在各台電腦安裝 VPN 軟體，可直接透過 VPS 既有的 Caddy 反向代理掛上獨立子網域（如 `https://kb.example.com/mcp`），並由 ASGI 中介層以常數時間比對（`hmac.compare_digest`）強制驗證 `Authorization: Bearer <token>`。

---

## 4. 小結

- **個人單機快速起步**：用 `stdio` 最省事，零網路設定。
- **進入多裝置協作與穩定維運**：將 MCP 抽成獨立 `Streamable HTTP` 服務（`127.0.0.1` 給同機 Hermes，Tailscale / HTTPS 給遠端電腦），搭配最小權限原則（Telegram 端不開放 `terminal` / `execute_code`），就能同時兼顧安全性、可維護性與跨裝置共用體驗。
