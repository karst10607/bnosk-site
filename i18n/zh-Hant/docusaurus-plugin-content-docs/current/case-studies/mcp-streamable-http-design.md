---
sidebar_position: 2
title: MCP Streamable HTTP 解耦與加密遠端連線設計規格
description: 將自建 MCP Server 從 stdio 子行程重構為獨立 Streamable HTTP 常駐服務的架構設計、安全驗證與多端共享藍圖
---

# MCP Streamable HTTP 解耦與加密遠端連線設計規格

本技術文件記錄如何將自建知識庫 MCP Server（`unified-kb`）從單機 `stdio` 子行程模式，演進為 **獨立常駐的 `Streamable HTTP` 服務**，同時解決三個實務痛點：

1. **熱更新不中斷**：修改知識庫或檢索程式後，僅需 1 秒重啟 MCP 服務，不再拖累常駐的 Telegram Gateway（Hermes）斷線重連。
2. **多裝置共享單一雲端大腦**：讓同機的 24H Telegram 助理（Hermes）與多台遠端電腦的開發代理（Antigravity IDE / CLI）共用同一份 3072 維 `SQLite-vec` 知識庫。
3. **端對端加密與最小曝險**：所有遠端連線皆走加密通道（Tailscale 私有網段或 Caddy 自動 HTTPS）並加上常數時間比對的 `Bearer Token` 驗證。

---

## 1. 架構演進對比（`stdio` → `Streamable HTTP`）

```mermaid
flowchart TB
    subgraph Before["演進前：stdio 子行程緊耦合"]
        TG1["Telegram"] --> H1["Hermes Gateway"]
        H1 -->|"stdin/stdout（改扣需重啟整個 Gateway）"| M1["unified-kb 子行程"]
        M1 --> DB1["knowledge.db"]
        PC1["遠端電腦 IDE"] -.->|"無法直接共用"| M1
    end

    subgraph After["演進後：Streamable HTTP 獨立服務"]
        TG2["Telegram"] --> H2["Hermes Gateway"]
        H2 -->|"本機迴圈 127.0.0.1:8765/mcp"| Svc["unified-kb（systemd / Docker 獨立常駐）"]
        PC2["台北 Mac / 福岡 ThinkPad / Win10 IDE"] -->|"Tailscale 100.x.y.z 或 Caddy HTTPS + Bearer Token"| Svc
        Svc --> DB2["knowledge.db（SQLite WAL 模式）"]
        Cron["每 30 分鐘 Cron 同步（flock）"] -->|"WAL 併發寫入"| DB2
    end
```

### 關鍵設計取捨

| 設計面向 | `stdio` 模式 | `Streamable HTTP` 模式 |
| :--- | :--- | :--- |
| **行程生命週期** | 綁定在宿主 Agent 之下，改程式須重啟宿主 | 獨立 `systemd` / Docker 服務，1 秒重啟不影響 Telegram |
| **服務對象** | 單一宿主（僅 Hermes 或僅本機 IDE） | 同機 Hermes + 多台跨地點電腦同時共用 |
| **資料庫併發** | 單一連線讀取 | SQLite 開啟 `WAL` + `busy_timeout=5000`，多讀單寫不鎖死 |
| **網路安全責任** | 無（純 OS 管線） | 強制綁定私網介面 + ASGI `Bearer Token` 驗證 + `/healthz` 健康探針 |

---

## 2. 認證與安全請求流程（Sequence Diagram）

遠端客戶端呼叫 `unified_search` 或 `get_images` 時，請求會經過加密傳輸層與 ASGI 驗證中介層；任何缺少或錯誤的 `Authorization` 標頭會在進入 MCP 業務層前即被 `401 Unauthorized` 攔截：

```mermaid
sequenceDiagram
    participant Client as 遠端電腦 IDE / Antigravity
    participant Tunnel as 加密通道（Tailscale 或 Caddy HTTPS）
    participant Auth as ASGI BearerAuth Middleware
    participant MCP as FastMCP / MCPServer (/mcp)
    participant DB as knowledge.db (SQLite-vec + FTS5)

    Client->>Tunnel: POST /mcp + Authorization: Bearer <64-char-token>
    Tunnel->>Auth: 解密後轉發至 127.0.0.1:8765/mcp
    Auth->>Auth: hmac.compare_digest() 常數時間比對 Token

    alt Token 無效或缺失
        Auth-->>Client: HTTP 401 Unauthorized（不觸碰任何資料）
    else Token 驗證通過
        Auth->>MCP: 派發 JSON-RPC Tool Call（unified_search）
        MCP->>DB: WAL 唯讀連線（vec0 預過濾 + CJK FTS5 + RRF）
        DB-->>MCP: 回傳精簡片段、連結與 resource_id
        MCP-->>Client: Streamable HTTP 回應結果
    end
```

---

## 3. 兩種遠端加密連線拓撲比較

```mermaid
flowchart LR
    subgraph Opt1["方案 A：Tailscale Split Tunnel（最高隱私）"]
        DevA["電腦 / 手機（100.x.y.a）"] -->|"WireGuard 點對點加密（不影響日常外網）"| VPSA["VPS Tailscale 網卡（100.x.y.b:8765）"]
        VPSA --> SvcA["unified-kb + Bearer Token"]
    end

    subgraph Opt2["方案 B：Caddy HTTPS 子網域（免裝 VPN 客戶端）"]
        DevB["任意裝置 Antigravity"] -->|"TLS 1.3 HTTPS"| CaddyB["Caddy（https://kb.example.com/mcp）"]
        CaddyB -->|"reverse_proxy 127.0.0.1:8765"| SvcB["unified-kb + Bearer Token"]
    end
```

- **方案 A（Tailscale Split Tunnel）**：VPS 防火牆**零開放對外埠**，外部掃描器完全看不見服務；預設採分流模式，不影響個人電腦日常上網。
- **方案 B（Caddy HTTPS + Bearer Token）**：無須在各台電腦安裝 VPN 軟體，只需貼入 URL 與 Token 即可連線，適合臨時換機或搭配雲端 Agent 使用。

---

## 4. 關鍵設定參考範本

### A. VPS 端 `systemd` 常駐服務（`/etc/systemd/system/unified-kb-mcp.service`）

> 注意：避開同機既有服務佔用的 `8080` 埠，改用獨立埠 `8765`，並僅監聽本機或 Tailscale 介面。

```ini
[Unit]
Description=Unified KB MCP Server (Streamable HTTP)
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=ubuntu
WorkingDirectory=/opt/unified-kb
EnvironmentFile=/opt/unified-kb/.env
Environment=UNIFIED_KB_ENV_FILE=/opt/unified-kb/.env
ExecStart=/opt/unified-kb/.venv/bin/python -m src.mcp_server --transport streamable-http --host 127.0.0.1 --port 8765
Restart=always
RestartSec=5
MemoryMax=512M

[Install]
WantedBy=multi-user.target
```

### B. ASGI 驗證中介層與健康檢查（`src/mcp_server.py` 摘要）

- `/healthz`：供 `systemd` / Docker Healthcheck 探測存活，回傳 `{"status": "ok"}`，不暴露業務資訊。
- `/mcp`：強制檢查 `Authorization: Bearer <MCP_BEARER_TOKEN>`，以 `hmac.compare_digest` 防止時序攻擊。

### C. 同機 Hermes 與遠端電腦的客戶端接法

**1. 同機 Hermes（走本機迴圈，不經公網）**：
```bash
hermes mcp add unified_kb http://127.0.0.1:8765/mcp
```

**2. 遠端電腦 Antigravity（`mcp_config.json`）**：
```json
{
  "mcpServers": {
    "unified-kb": {
      "serverUrl": "https://kb.example.com/mcp",
      "headers": {
        "Authorization": "Bearer <你的64碼隨機Token>"
      }
    }
  }
}
```

---

## 5. 變更邊界檢查表（什麼時候還需要 `/new`？）

| 變更類型 | 是否需重啟 `unified-kb` | 是否需重啟 Hermes | Telegram 是否需 `/new` |
| :--- | :---: | :---: | :---: |
| 每 30 分鐘同步新筆記 / 新圖片 | 否 | 否 | **否** |
| 修改搜尋排序 / FTS5 分詞 / 縮圖品質 | 是（1 秒） | **否** | **否** |
| 新增或刪除 MCP 工具名稱（如新增 `get_images`） | 是（1 秒） | 否（重連即取得） | **是**（舊對話會沿用舊工具表） |
| 修改 `SOUL.md` 或預設 LLM 模型 | 否 | 視項目而定 | **是** |

---

## 6. 實戰落地與踩坑筆記（Production Notes）

以下為實際在 ARM64 Ubuntu 24.04 VPS 上完成 `stdio` → `Streamable HTTP` 切換後的驗證紀錄（已去除所有環境敏感資訊）：

1. **systemd `EnvironmentFile=` 覆寫順序陷阱**
   - 原本在 unit 檔同時寫了 `EnvironmentFile=.env`（內含開發預設值 `MCP_TRANSPORT=stdio`）與 `Environment=MCP_TRANSPORT=streamable-http`。實測發現 systemd 會讓 `EnvironmentFile=` 覆寫 `Environment=`，導致行程以 `stdio` 啟動並在背景遭遇 EOF 後瞬間正常退出（`Deactivated successfully`）。
   - **解法**：在 `src/mcp_server.py` 加上明確的 CLI 參數（`--transport streamable-http --host 127.0.0.1 --port 8765`），讓啟動參數的優先權永遠高於 `.env`。
2. **安全邊界實測驗證清單**
   - `ss -tlnp` 確認僅監聽 `127.0.0.1:8765`（零公網曝險）。
   - `GET /healthz` 回傳 `HTTP 200 {"status":"ok"}`。
   - 未帶憑證的 `POST /mcp` 回傳 `HTTP 401 Unauthorized`。
   - 同機 Agent 帶入環境變數展開的 `Authorization: Bearer ${TOKEN}` 後，2 秒內完成握手並穩定列出全部 4 個工具（`unified_search`、`get_document`、`kb_stats`、`get_images`）。
3. **維運體感改善**
   - 解耦後修改檢索程式只需 `systemctl restart unified-kb-mcp`（約 1～2 秒），不再需要等待 Telegram Gateway 長達 40 秒的優雅重啟與重連。
