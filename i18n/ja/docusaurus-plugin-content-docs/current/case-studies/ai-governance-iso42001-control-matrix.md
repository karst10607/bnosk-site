---
sidebar_position: 3
title: "AI エージェントガバナンス事例：ISO/IEC 42001・ISO 27001・NIST AI RMF マッピング"
description: セルフホスト AI ナレッジ基盤に対する GRC-as-Code 実践 — AI システム台帳、信頼境界脅威モデル、フレームワーク横断コントロールマトリクス、AI 影響評価（AIIA）
---

# AI エージェントガバナンス事例：セルフホスト MCP 基盤の ISO/IEC 42001・ISO 27001・NIST AI RMF マッピング

> **適用範囲と透明性に関する注記**：本記事は、筆者自身が運用するセルフホスト AI ナレッジ基盤（[ARM VPS マルチモーダル知識ベース](/docs/case-studies/vps-sqlite-vec-hermes) および [MCP Streamable HTTP 仕様](/docs/case-studies/mcp-streamable-http-design)）に対して、**ISO/IEC 42001:2023（AIMS）**・**ISO/IEC 27001:2022（ISMS）**・**NIST AI RMF 1.0** を適用した **GRC-as-Code リファレンス構成** です。技術的統制を監査可能なガバナンス成果物へ落とし込む実践例を示すものであり、第三者認証取得済みシステムではありません。

**検索（RAG）**・**外部クラウド LLM**・**ツール実行（MCP）** を組み合わせたモダンな AI エージェントでは、Web クリップ経由の間接プロンプトインジェクション、課題管理ツールへの意図しない書き込み、ローカルファイル操作によるパストラバーサルなど、従来の紙ベースチェックリストでは捉えきれないリスクが発生します。

本ドキュメントでは、実システムに実装・検証済みの技術的統制を国際標準フレームワークおよび検証可能な監査証跡（Evidence）へ直接マッピングします。

---

## 1. AI システム台帳（AI System Inventory — ISO/IEC 42001 A.4 / A.6）

| 資産・コンポーネント | AI ライフサイクル上の役割 | 信頼境界 | データ区分 | アクセス・権限モデル |
| :--- | :--- | :--- | :--- | :--- |
| **`gemini-embedding-2`**（外部 API） | マルチモーダル埋め込み（テキスト・縮小画像・PDF 分割） | サードパーティクラウド | 内部／機微タグ付 | `.env`（`0600`）管理 API キー・HTTPS 発信のみ |
| **`gemini-3.8-flash`**（外部 API） | 推論・画像認識・ツール呼び出し制御 | サードパーティクラウド | 内部／ユーザープロンプト | `.env`（`0600`）管理 API キー・ステートレス処理 |
| **Hermes Agent Gateway**（`systemd`） | Telegram ゲートウェイ（Long Polling）およびツールルーター | セルフホスト VPS | 内部／セッション状態 | 単一ユーザー許可リスト・**`terminal` / `execute_code` / `file` 無効化** |
| **`unified-kb` MCP Server**（`Streamable HTTP`） | ベクトル（`sqlite-vec`）＋ CJK FTS5 ハイブリッド検索・画像取得 | セルフホスト VPS（`127.0.0.1:8765`） | 内部／読み取り専用検索 | ループバック限定バインド＋定数時間 `Bearer Token` |
| **`plane` MCP Server**（公式 `stdio`） | セルフホスト Plane 課題管理へのリアルタイム読み書き | セルフホスト VPS | 内部プロジェクトデータ | 環境変数経由の Personal Access Token |
| **`plane-local-upload` MCP Server**（自作 `stdio`） | Telegram キャッシュ画像の Plane 添付アップロード | セルフホスト VPS | 一時キャッシュ（`<= 5 MB`） | `realpath()` によるキャッシュディレクトリ厳格ホワイトリスト |
| **Joplin Server PostgreSQL** | ノート・画像・PDF の一次データソース | セルフホスト VPS | コールドアーカイブ／機微混在 | `default_transaction_read_only = on` 強制 |

---

## 2. 信頼境界と多層防御アーキテクチャ

```mermaid
flowchart TB
    subgraph Untrusted["Zone 0：外部・潜在的に信頼できない入力"]
        User["許可済みユーザー（Telegram Allowlist）"]
        WebClip["Web クリップ記事・PDF\n（間接プロンプトインジェクション面）"]
    end

    subgraph ControlPlane["Zone 1：エージェント制御層（最小権限）"]
        GW["Hermes Gateway\n- 単一ユーザー ID 制限\n- シェル／コード実行／汎用ファイル操作を削除\n- 書き込み操作は明示指示のみ許可"]
    end

    subgraph ToolBoundary["Zone 2：技術的ガードレール（MCP 層）"]
        Auth["ASGI BearerAuth ミドルウェア\n(hmac.compare_digest + 127.0.0.1 限定)"]
        PathGuard["ローカルアップロード保護\n(os.path.realpath + commonpath 制限 + 5 MB 上限)"]
        PlaneMCP["公式 Plane MCP\n（明示指示時のみ起動）"]
    end

    subgraph DataLayer["Zone 3：データ・監査証跡層"]
        PG["Joplin PostgreSQL\n（読み取り専用トランザクション強制）"]
        KB["knowledge.db (SQLite WAL)\n+ 物理スライス分離（sensitive 除外）"]
        Git["プライベート Git Repo + 専用 Deploy Key\n（変更履歴と機密スキャン）"]
    end

    User --> GW
    WebClip -.->|"索引化テキスト・画像"| KB
    GW -->|"ループバック + Bearer Token"| Auth --> KB
    GW -->|"明示的な起票・更新時のみ"| PlaneMCP
    GW -->|"明示的な添付指示時のみ"| PathGuard --> PlaneMCP
    PG -->|"読み取り専用同期"| KB
    Git -.->|"監査可能な変更管理"| ToolBoundary
```

---

## 3. フレームワーク横断コントロールマトリクス

以下の統制はすべて実コードまたはインフラ設定として実装済みであり、**ISO/IEC 42001:2023**・**ISO/IEC 27001:2022**・**NIST AI RMF 1.0** に対応付けています。

| 統制 ID | 実装済みの技術的／運用的統制 | ISO/IEC 42001:2023 | ISO/IEC 27001:2022 | NIST AI RMF 1.0 | 検証可能な監査証跡（Evidence） |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **CTL-01** | **ツール攻撃面の最小化**：Telegram の `platform_toolsets` から `terminal`・`execute_code`・`file` を完全削除。 | A.6.2.6（AI システム運用監視） | A.8.2（特権アクセス権） | `MANAGE 2.2`, `GOVERN 1.4` | `~/.hermes/config.yaml`（`platform_toolsets.telegram`） |
| **CTL-02** | **単一ユーザー許可リスト**：`TELEGRAM_ALLOWED_USERS` で未認可アカウントを LLM 呼び出し前に遮断。 | A.6.2.2（要件・アクセス境界） | A.5.15（アクセス制御）、A.8.5（安全な認証） | `GOVERN 1.5`, `MANAGE 2.4` | `~/.hermes/.env` 設定確認および起動ログ |
| **CTL-03** | **パストラバーサル／シンボリックリンク防御**：`plane-local-upload` で `os.path.realpath()` と `os.path.commonpath()` によるキャッシュ内限定と 5 MB 上限を強制。 | A.6.2.4（検証・妥当性確認） | A.8.28（セキュアコーディング） | `MEASURE 2.6`, `MANAGE 2.3` | `/etc/passwd`・`../`・プレフィックス回避・シンボリックリンク・`> 5 MB` を拒否する自動テストログ |
| **CTL-04** | **上流 DB の読み取り専用強制**：`PGOPTIONS="-c default_transaction_read_only=on"` で Joplin Postgres への誤書き込みを物理的に防止。 | A.7.4（データの品質と完全性） | A.8.3（情報アクセス制限） | `MAP 2.3`, `MANAGE 2.2` | `src/sync_joplin.py` の接続オプション |
| **CTL-05** | **ループバック限定＋定数時間トークン認証**：`127.0.0.1:8765` 限定待受けと `hmac.compare_digest()` による Bearer 認証。 | A.6.2.5（デプロイと運用セキュリティ） | A.8.20（ネットワークセキュリティ）、A.8.24（暗号） | `MANAGE 2.3` | `ss -tlnp` 出力＋未認証 `HTTP 401` 応答テスト |
| **CTL-06** | **Human-in-the-Loop 書き込み規約**：`SOUL.md` にて通常の画像送信では Plane に触れず、明示指示時のみ起票・添付を許可。 | A.9.3（人間による監督・意図した利用） | A.5.1（情報セキュリティ方針） | `GOVERN 3.2`, `MANAGE 3.1` | `~/.hermes/SOUL.md` 行動規約セクション |
| **CTL-07** | **変更管理と最小スコープ鍵管理**：自作 MCP コードをプライベート Git で管理し、単一リポジトリ専用 SSH Deploy Key を採用。`.env` / `.db` を除外し正規表現機密スキャンを実施。 | A.6.2.8（ログ記録と追跡可能性） | A.8.32（変更管理）、A.5.17（認証情報） | `GOVERN 4.1`, `MEASURE 2.11` | Git コミット履歴、Deploy Key 権限範囲、`git grep` ゼロ機密検証 |
| **CTL-08** | **データ分類と物理スライス分離（複数ユーザー設計）**：機微ノートに `sensitive` タグを付与し、共有 Bot 用途ではプロンプト頼みではなく物理分割 SQLite DB と別プロファイル（`HERMES_HOME`）で隔離。 | A.7.5（データ来歴・前処理）、A.5.4（影響緩和） | A.5.12（情報の分類） | `MAP 3.5`, `MANAGE 1.3` | SQL スライス設計・独立プロファイル境界 |

---

## 4. AI システム影響評価（AIIA）およびリスク登録簿（ISO/IEC 42001 Clause 6.1.4 / A.5）

| リスク ID | リスクシナリオ | 分類 | 対策前（発生確率／影響） | 実装済み緩和策 | 残余リスク |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **RSK-01** | **間接プロンプトインジェクション**：Web クリップ内の悪意ある命令が VPS コマンド実行や機密流出を試みる。 | OWASP LLM01／機密性・完全性 | 中／**極大** | `CTL-01`（シェル／汎用ファイルツール削除）＋ `CTL-03`（キャッシュ限定アップロード）＋ `CTL-06`（明示指示のみ書き込み）。 | **低** |
| **RSK-02** | **課題管理ツールへの意図しない汚染**：日常の画像質問で誤って Plane チケット作成や添付が走る。 | 運用／人間監督（A.9.3） | 中／中 | `CTL-06` により画像認識会話と Plane 操作を厳格分離し、添付 MCP の自動発火を禁止。 | **低** |
| **RSK-03** | **複数ユーザー間のプライバシー混在**：1 つのゲートウェイを家族や協力者と共用すると、機微メモや過去会話（`session_search`）が露出する。 | プライバシー／機密性（A.5.12） | 高／**高** | 現在は `CTL-02` で単一ユーザー限定。共有要件が出た場合は `CTL-08`（独立 `HERMES_HOME`＋物理スライス DB）を必須とする設計原則を明文化。 | **低**（構成境界で統制） |
| **RSK-04** | **ハルシネーションと文脈誤認**：個人固有の名称や写真を外部の一般的な概念と取り違え、誤った外部情報を返す。 | 信頼性・正確性（NIST `MEASURE 2.5`） | 中／中 | `SOUL.md` で `unified_kb` 優先検索・元リンク提示（`url` + `source_url`）・`ImageContent` 目視確認を強制。 | **低〜中**（出典リンクでユーザーが確認可能） |
| **RSK-05** | **サードパーティモデル提供者への送信リスク**：クラウドの LLM／埋め込み API へ個人メモや画像を送信する。 | サードパーティリスク（ISO 42001 A.10） | 中／中 | 有償 API 枠の活用、`sensitive` タグ除外オプション、画像リサイズ（`<= 1536px`）、将来のローカルモデル差し替え可能な抽象化設計。 | **中**（受容し文書化済み） |

---

## 5. Docs as Code から Compliance as Code へ

モダンな Technical GRC において、**ガバナンスが現場で機能し続ける鍵は「統制と監査証跡をエンジニアリングの日常ワークフローに組み込むこと」** にあります。

- **バージョン管理された統制**：インフラ定義・MCP コード・ドキュメントを Git で一元管理し、変更者・日時・ロールバック経路を常に追跡可能にする。
- **自動検証ゲート**：パストラバーサル拒否テスト、機密情報スキャン、Docusaurus CI のリンク切れ検証を自動実行し、手作業のチェック表依存を減らす。
- **現場と監査の橋渡し**：技術実装を ISO 42001 / ISO 27001 / NIST AI RMF の共通言語へ整理することで、エンジニア・監査人・経営層が同じ単一情報源（Single Source of Truth）を参照できる状態を作ります。
