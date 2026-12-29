---
slug: mcp-stdio-vs-streamable-http
title: "MCP 実戦ノート：stdio から Streamable HTTP へ移行し、常駐 Agent の再起動問題と暗号化マルチデバイス共有を解決"
authors: [koto]
tags: [mcp, ai-infra, docs-as-code]
date: 2026-12-27
---

自作の `SQLite-vec` マルチモーダル知識ベース（`unified-kb`）を VPS 常駐の AI アシスタント（Hermes Agent）へ接続した際、運用上の大きなストレスに直面しました。**検索ロジックやツールを少し修正するたびに Telegram Gateway ごと再起動が必要になり、30〜40 秒も再接続を待たされる**のです。

本記事では `stdio` と `Streamable HTTP` の違い、安全なリモート暗号化方式、そして移行後もどの変更で `/new` が必要になるかを整理します。

{/* truncate */}

## 1. 2 つの MCP トランスポート方式の比較

```mermaid
flowchart LR
    subgraph ModeA["方式 A：stdio（子プロセス密結合）"]
        GW1["Hermes Gateway"] -->|"stdin / stdout パイプ"| Py1["unified-kb 子プロセス"]
    end

    subgraph ModeB["方式 B：Streamable HTTP（独立常駐サービス）"]
        GW2["Hermes Gateway"] -->|"127.0.0.1:8765/mcp"| Svc["unified-kb 独立サービス（systemd/Docker）"]
        PC["リモート PC Antigravity"] -->|"Tailscale または Caddy HTTPS + Bearer Token"| Svc
    end
```

| 比較項目 | `stdio`（標準ローカル方式） | `Streamable HTTP`（独立サービス方式） |
| :--- | :--- | :--- |
| **導入の手軽さ** | 極めて簡単（ポート・認証不要でホストが自動起動） | 中程度（`systemd` や Docker 化＋認証ミドルウェアが必要） |
| **修正時のホットリロード** | `.py` 変更のたびにホスト Gateway の再起動が必要 | **`unified-kb` の 1 秒再起動のみ、Telegram は無停止** |
| **マルチクライアント共有** | 単一ホストのみ | **VPS 内の Hermes と複数台の PC IDE で同一 DB を共有** |
| **ネットワークセキュリティ** | OS パイプのみ（外部露出なし） | ループバック／Tailscale 限定、または Caddy HTTPS + `Bearer Token` 必須 |

---

## 2. 分離後も Telegram で `/new` が必要になるケースは？

`unified-kb` を独立サービス化しても、運用上は 2 種類の変更境界が残ります。

```mermaid
sequenceDiagram
    participant U as ユーザー（Telegram）
    participant H as Hermes セッション
    participant M as unified-kb（Streamable HTTP）

    Note over H,M: ケース 1：検索アルゴリズム改善や新規ノート同期
    M-->>M: 1秒再起動、または knowledge.db へバックグラウンド書き込み
    U->>H: 既存チャットでそのまま質問（/new 不要）
    H->>M: 既存の unified_search を呼び出し
    M-->>H: 即座に最新ロジックの結果を返却

    Note over H,M: ケース 2：新規ツール追加 / SOUL.md 変更 / モデル切替
    U->>H: /new で新しいセッションを開始
    H->>M: 再ハンドシェイクで最新ツール一覧（get_images 等）を取得
```

1. **`/new` 不要**：30 分ごとのノート・画像差分同期、検索フィルタ修正、ランキング調整、画像リサイズ調整。
2. **`/new` 必要**：MCP ツール定義の追加・名称変更（`get_images` 追加など）、`SOUL.md` の行動ルール変更、過去会話の誤認識リセット。

---

## 3. リモート暗号化接続の実践パターン

無認証の HTTP ポートをインターネットへ直接公開するのは厳禁です。実用的な選択肢は以下の 2 つです。

1. **Tailscale プライベート網（Split Tunnel）＋ Bearer Token**：
   - VPS の公開ポート開放ゼロで外部スキャナから完全不可視。
   - `100.x.y.z` 帯域のみ暗号化するため、通常のネット閲覧速度を落としません。
2. **Caddy 自動 HTTPS ＋ 定数時間 Bearer Token**：
   - 端末ごとに VPN ソフトを入れたくない場合に有効。Caddy で専用サブドメイン（例：`https://kb.example.com/mcp`）を立て、ASGI 層で `hmac.compare_digest` によるトークン検証を強制します。

---

## 4. まとめ

- **単機での検証・立ち上げ**：ネットワーク設定不要の `stdio` が最速。
- **マルチデバイス運用・本番保守**：MCP を独立した `Streamable HTTP` サービスへ切り出し（ローカルは `127.0.0.1`、外部端末は Tailscale または HTTPS）、Telegram 側の最小権限化（`terminal` / `execute_code` 削除）と組み合わせることで、安全性と開発スピードを両立できます。
