---
sidebar_position: 2
title: MCP Streamable HTTP 分離・暗号化リモート接続 設計仕様
description: 自作 MCP Server を stdio 子プロセスから独立した Streamable HTTP 常駐サービスへ移行するアーキテクチャ設計・認証方式・運用知見
---

# MCP Streamable HTTP 分離・暗号化リモート接続 設計仕様

本仕様書は、自作ナレッジベース MCP Server（`unified-kb`）を単一ホスト向けの `stdio` 子プロセスから **独立常駐型の `Streamable HTTP` サービス**へ移行し、以下の 3 つの実務課題を同時解決した設計を記録したものです。

1. **無停止ホットリロード**：検索ロジックを修正しても MCP サービスを 1 秒再起動するだけで反映でき、常駐する Telegram Gateway（Hermes）を切断・再接続させずに済む。
2. **マルチデバイスでの共有**：同一 VPS 上の 24時間 Telegram アシスタント（Hermes）と、複数 PC の開発 IDE（Antigravity IDE / CLI）が同じ 3072 次元 `SQLite-vec` DB を同時参照できる。
3. **エンドツーエンド暗号化と最小露出**：すべてのリモート接続は暗号化経路（Tailscale プライベート網または Caddy 自動 HTTPS）を経由し、定数時間比較の `Bearer Token` 認証を強制する。

---

## 1. アーキテクチャ移行比較（`stdio` → `Streamable HTTP`）

```mermaid
flowchart TB
    subgraph Before["移行前：stdio 子プロセス密結合"]
        TG1["Telegram"] --> H1["Hermes Gateway"]
        H1 -->|"stdin/stdout（変更ごとに Gateway 再起動が必要）"| M1["unified-kb 子プロセス"]
        M1 --> DB1["knowledge.db"]
        PC1["リモート PC IDE"] -.->|"直接共有不可"| M1
    end

    subgraph After["移行後：Streamable HTTP 独立サービス"]
        TG2["Telegram"] --> H2["Hermes Gateway"]
        H2 -->|"ループバック 127.0.0.1:8765/mcp"| Svc["unified-kb（systemd / Docker 常駐）"]
        PC2["Mac / Linux / Win10 IDE"] -->|"Tailscale 100.x.y.z または Caddy HTTPS + Bearer Token"| Svc
        Svc --> DB2["knowledge.db（SQLite WAL モード）"]
        Cron["30分 Cron 同期（flock）"] -->|"WAL 並行書き込み"| DB2
    end
```

### 主な設計トレードオフ

| 観点 | `stdio` モード | `Streamable HTTP` モード |
| :--- | :--- | :--- |
| **プロセス寿命** | ホスト Agent に従属（修正時はホスト再起動必須） | 独立した `systemd` / Docker 常駐（1秒再起動で Telegram 無停止） |
| **利用クライアント** | 単一ホストのみ | 同一 VPS の Hermes ＋ 複数リモート PC の IDE で同時共有 |
| **DB 並行性** | 単一接続読み取り | SQLite `WAL` + `busy_timeout=5000` により読み書き競合を防止 |
| **セキュリティ責務** | なし（OS パイプのみ） | プライベート IF 限定バインド + ASGI `Bearer Token` 認証 + `/healthz` |

---

## 2. 認証とリクエスト処理シーケンス

リモートクライアントからの `unified_search` や `get_images` 呼び出しは、暗号化トンネルと ASGI 認証ミドルウェアを通過します。不正または欠落した `Authorization` ヘッダは MCP 層に到達する前に `401 Unauthorized` で即時遮断されます。

```mermaid
sequenceDiagram
    participant Client as リモート PC IDE / Antigravity
    participant Tunnel as 暗号化経路（Tailscale または Caddy HTTPS）
    participant Auth as ASGI BearerAuth Middleware
    participant MCP as FastMCP / MCPServer (/mcp)
    participant DB as knowledge.db (SQLite-vec + FTS5)

    Client->>Tunnel: POST /mcp + Authorization: Bearer <64文字トークン>
    Tunnel->>Auth: 復号後 127.0.0.1:8765/mcp へ転送
    Auth->>Auth: hmac.compare_digest() で定数時間検証

    alt トークン無効または欠落
        Auth-->>Client: HTTP 401 Unauthorized（データ層へ未到達）
    else 認証成功
        Auth->>MCP: JSON-RPC Tool Call（unified_search）をディスパッチ
        MCP->>DB: WAL 読み取り検索（vec0 事前フィルタ + CJK FTS5 + RRF）
        DB-->>MCP: スニペット・リンク・resource_id を返却
        MCP-->>Client: Streamable HTTP レスポンス返却
    end
```

---

## 3. リモート暗号化接続トポロジ比較

```mermaid
flowchart LR
    subgraph Opt1["方式 A：Tailscale Split Tunnel（最高プライバシー）"]
        DevA["PC / スマホ（100.x.y.a）"] -->|"WireGuard P2P 暗号化（通常通信に影響なし）"| VPSA["VPS Tailscale NIC（100.x.y.b:8765）"]
        VPSA --> SvcA["unified-kb + Bearer Token"]
    end

    subgraph Opt2["方式 B：Caddy HTTPS サブドメイン（VPN クライアント不要）"]
        DevB["任意端末の Antigravity"] -->|"TLS 1.3 HTTPS"| CaddyB["Caddy（https://kb.example.com/mcp）"]
        CaddyB -->|"reverse_proxy 127.0.0.1:8765"| SvcB["unified-kb + Bearer Token"]
    end
```

- **方式 A（Tailscale Split Tunnel）**：VPS ファイアウォールの公開ポートは **ゼロ**。外部スキャナから完全に不可視で、日常のインターネット通信速度にも影響しません。
- **方式 B（Caddy HTTPS + Bearer Token）**：クライアント側へ VPN ソフトを入れる必要がなく、URL とトークンだけで即接続できます。

---

## 4. 設定リファレンステンプレート

### A. VPS 側 `systemd` 常駐サービス（`/etc/systemd/system/unified-kb-mcp.service`）

> 注意：既存サービスが利用する `8080` 番ポートを避け、`8765` 番をループバックまたはプライベート網限定で待受けます。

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

### B. ASGI 認証ミドルウェアとヘルスチェック（`src/mcp_server.py`）

- `/healthz`：生存監視用に `{"status": "ok"}` のみを返却し、内部情報は露出させない。
- `/mcp`：`hmac.compare_digest` でタイミング攻撃を防ぎつつ `Authorization: Bearer <MCP_BEARER_TOKEN>` を強制検証。

### C. クライアント接続例（同一 VPS の Hermes / リモート PC）

**1. 同一 VPS 上の Hermes（ループバック直結）**：
```bash
hermes mcp add unified_kb http://127.0.0.1:8765/mcp
```

**2. リモート PC の Antigravity（`mcp_config.json`）**：
```json
{
  "mcpServers": {
    "unified-kb": {
      "serverUrl": "https://kb.example.com/mcp",
      "headers": {
        "Authorization": "Bearer <64文字ランダムトークン>"
      }
    }
  }
}
```

---

## 5. 変更境界チェック表（いつ `/new` が必要か？）

| 変更内容 | `unified-kb` 再起動 | Hermes 再起動 | Telegram で `/new` |
| :--- | :---: | :---: | :---: |
| 30分ごとの新規ノート／画像同期 | 不要 | 不要 | **不要** |
| 検索スコア調整・FTS5・画像リサイズ調整 | 必要（1秒） | **不要** | **不要** |
| MCP ツール名の追加・削除（例：`get_images` 追加） | 必要（1秒） | 不要（再接続で取得） | **必要**（既存会話は旧ツール一覧を保持） |
| `SOUL.md` 編集・デフォルト LLM 変更 | 不要 | 項目による | **必要** |

---

## 6. 本番導入時の検証メモ（Production Notes）

ARM64 Ubuntu 24.04 VPS で実際に移行・検証した際の知見（機密情報除去済み）：

1. **`systemd` の `EnvironmentFile=` 上書き順序の罠**
   - `EnvironmentFile=.env`（ローカル開発用の `MCP_TRANSPORT=stdio` を含む）と `Environment=MCP_TRANSPORT=streamable-http` を併記したところ、`EnvironmentFile=` が優先され、`stdio` で起動した直後に EOF を受けて正常終了（`Deactivated successfully`）する事象が発生。
   - **対策**：`src/mcp_server.py` に明示的な CLI フラグ（`--transport streamable-http --host 127.0.0.1 --port 8765`）を追加し、CLI 引数が `.env` より常に優先される設計に修正。
2. **セキュリティ境界の実機検証**
   - `ss -tlnp` で `127.0.0.1:8765` のみ待受けを確認（パブリック露出ゼロ）。
   - `GET /healthz` が `HTTP 200 {"status":"ok"}` を返却。
   - 認証なしの `POST /mcp` が `HTTP 401 Unauthorized` で拒否。
   - Hermes から `Authorization: Bearer ${TOKEN}` 付きで 2 秒以内にハンドシェイク完了し、全 4 ツール（`unified_search`・`get_document`・`kb_stats`・`get_images`）を認識。
3. **運用体感の改善**
   - 検索ロジック改修後の反映が 40 秒の Gateway 再起動待ちから 1〜2 秒の `systemctl restart unified-kb-mcp` へと劇的に短縮されました。
