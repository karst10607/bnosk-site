---
sidebar_position: 1
title: ARM VPS マルチモーダル知識ベースと 24時間 AI アシスタント構成
description: SQLite-vec 3072次元、Joplin Server Postgres 読み取り専用直結、MCP、Hermes Agent を単一 ARM VPS に統合した個人知識ハブの構築事例
---

# 単一 ARM VPS で構築する 24時間マルチモーダル個人知識ベース（SQLite-vec + Joplin + Hermes）

## 1. 背景と課題

複数の PC（macOS / Linux / Windows）とスマートフォンを併用する日常業務では、メモアプリとプロジェクト管理ツールの間に 3 つの分断が生じがちです。

1. **検索能力の限界**：一般的なメモアプリは日本語・中国語の分かち書きや画像内テキスト（OCR・視覚的意味検索）、言語横断検索（例：日本語や中国語で英語記事・PDF を検索）に弱い。
2. **コールド／ホットデータの混在**：過去の Web クリップ数千件を Plane などの課題管理ツールにすべて投入するとノイズが膨大になる一方、静的メモだけではタスク進捗を追えない。
3. **PC スリープ時の利用不可**：ベクトル DB や AI エージェントをノート PC 上で動かすと、外出時やスリープ中にスマホから検索できなくなる。

### 解決アプローチ：コールド／ホット分離 ＋ 単一 24時間クラウドハブ

- **Joplin（コールドアーカイブ）**：過去のノート、スクリーンショット、写真、PDF を丸ごと保管。
- **Plane（ホットワークベンチ）**：進行中のタスク（Work Items）と設計ページ（Pages）を管理し、AI エージェントが着手順・進捗を更新。
- **Oracle Cloud ARM VPS（2 OCPU / 12 GB RAM）**：ベクトル DB（`SQLite-vec` + `FTS5`）、差分同期 Cron、24時間 Telegram AI アシスタント（`Hermes Agent`）を 1 台に集約し、各端末はシンクライアント化。

---

## 2. システムアーキテクチャ

```mermaid
flowchart TB
    subgraph Clients["マルチデバイス端末（Mac / Linux / Win10 / スマホ）"]
        JApp["Joplin App（通常同期）"]
        TG["Telegram（24時間 Q&A・画像閲覧）"]
        IDE["デスクトップ AI IDE（コーディング・編集）"]
    end

    subgraph VPS["Oracle Cloud ARM64 VPS（Ubuntu 24.04, 2 OCPU / 12GB）"]
        Caddy["Caddy（自動 HTTPS + /open/ リダイレクト）"]
        JServer["Joplin Server + PostgreSQL"]
        Plane["Plane（Work Items + Pages）"]

        subgraph UKB["unified-kb 検索エンジン"]
            Cron["30分ごとの差分同期（flock 排他制御）"]
            DB["knowledge.db（SQLite WAL + vec0 3072d + CJK FTS5）"]
            MCP["MCP Server（unified_search / get_document / get_images）"]
        end

        Hermes["Hermes Agent（systemd 常駐・シェル無効サンドボックス）"]
    end

    subgraph Cloud["Google AI Studio"]
        GemEmbed["gemini-embedding-2（3072次元マルチモーダル）"]
        GemLLM["gemini-3.8-flash（推論・画像認識）"]
    end

    JApp -->|"HTTPS 同期"| Caddy
    Caddy --> JServer
    JServer -->|"読み取り専用直結（17GB 重複ゼロ）"| Cron
    Plane -->|"ローカル REST API"| Cron
    Cron -->|"50件バッチ / 画像リサイズ / PDF 6頁分割"| GemEmbed
    Cron -->|"SHA-256 差分 Upsert"| DB
    DB --> MCP

    TG <-->|"Long Polling（受信ポート開放不要）"| Hermes
    Hermes <--> GemLLM
    Hermes -->|"MCP stdio / HTTP"| MCP
    Hermes -.->|"Plane MCP（起票・更新）"| Plane
    IDE -.->|"暗号化リモート MCP（Tailscale / HTTPS）"| MCP
```

---

## 3. 実運用で採用した 6 つの設計ポイント（と回避した落とし穴）

### 設計 1：Joplin Server PostgreSQL への読み取り専用直結で 17 GB 削減
当初は VPS 内にヘッドレス版 Joplin CLI を導入して同期する予定でしたが、2 つの課題が顕在化しました。
- 同一 VPS 上に約 17 GB の画像・添付ファイルを二重保存してしまう。
- クライアント側の同期パスワードやバージョン互換性（Note Lock マイグレーション等）の保守コストが増える。

同一サーバ上の PostgreSQL へ **`default_transaction_read_only = on`** で直接読み取り接続する方式へ切り替えた結果：
- **同期パスワード不要・クライアント処理ゼロ・ディスク 17 GB 節約**を達成。
- **差分チェック 0.1 秒未満**：タイムスタンプとサイズ比較のみで未変更の約 2 万枚の画像をスキップし、不要なバイナリ読み込みを完全に排除。

### 設計 2：CJK 2-gram FTS5 ＋ `sqlite-vec` ネイティブ事前フィルタ
- SQLite 標準の `unicode61` は空白区切り前提のため日本語・中国語を取りこぼし、`trigram` は 2 文字語（例：「福岡」「確定」など）を取りこぼします。英単語を保持しつつ連続 CJK 文字を重複 2-gram 展開する軽量 Python トークナイザと **RRF（Reciprocal Rank Fusion）** を組み合わせることで、追加 C 拡張なしに ARM64 上で高精度な日英中ハイブリッド検索を実現しました。
- テキストチャンク（約 2.5 万件）が画像チャンクを圧倒するため、全体 KNN 後のフィルタリングでは画像検索が 0 件になる問題が発生しました。`sqlite-vec` の事前フィルタ構文 `AND rowid IN (SELECT id FROM chunks WHERE modality = ?)` へ変更し、画像単体検索でも 100% ヒットするようになりました。

### 設計 3：マルチモーダルバッチ埋め込みと決定論的 PDF ハッシュ
- **テキスト埋め込み 50 倍高速化**：`gemini-embedding-2` に 50 チャンクを個別の `types.Content` としてバッチ送信（失敗時は単件フォールバック）し、4,700 件超のノートを数分で 3072 次元化。
- **画像転送量 80% 削減**：10 KB 未満のアイコンを除外し、Pillow で長辺 `<= 1536px` にメモリ内リサイズしてから送信することで OCR・視覚精度を維持しつつ帯域を大幅節約。
- **PDF 再課金の罠を回避**：`pymupdf` で 6 ページずつ分割生成した一時 PDF バイト列には毎回異なるタイムスタンプが埋め込まれるため、元 PDF の指紋とページ範囲で SHA-256 を算出する設計に変更し、再実行時のスキップ率 100% を実現。

### 設計 4：Telegram の最小権限ハードニング（シェル／コード実行を完全削除）
本 VPS には本番の Joplin・Plane データベースが同居しているため、Telegram 側の `platform_toolsets` を検索・補助ツールのみに限定し、**`terminal`・`execute_code`・`file` を完全に削除**。誤操作や間接プロンプトインジェクションによるホスト侵害リスクを根本から遮断しています。

### 設計 5：MCP `ImageContent` による Telegram 元画像インライン配信
モバイル版 Telegram の内蔵ブラウザでは `joplin://` カスタムスキームのパラメータが欠落することが多いため、MCP Server に `get_images(resource_ids)`（1 回最大 4 枚）を追加し、標準の MCP `ImageContent` を返却する構成としました。
1. Hermes が画像をキャッシュし、マルチモーダルモデルで内容を目視確認。
2. 回答時に `MEDIA:<path>` で鮮明な元画像を Telegram へ直接送信し、あわせて中継リンク（`https://notes.example.com/open/<id>`）と元記事 URL（`source_url`）を提示します。

### 設計 6：1 回の埋め込み課金 ＋ 物理スライスによる権限分離（将来拡張）
将来的に家族や共同作業者向けの Bot を用意する際も、プロンプト頼みの制限ではなく SQLite 単一ファイル特性を活かした**物理データベース分割**が可能です。
- マスター `knowledge.db` で Embedding 課金は 1 回のみ。
- 定期 SQL で許可ノートブックのみ（`sensitive` タグ除外）をベクトル込みで 1 秒以内に `family.db` へ複製すれば、追加 API 費用ゼロで 100% 物理分離できます。

---

## 4. 実測スケールとリソース消費

| 指標 | 実測値 |
| :--- | :--- |
| **総インデックス数** | 46,385 チャンク（テキスト 4,744 ノート + 画像 19,695 枚 + PDF 1,965 ブロック） |
| **ベクトル次元数** | 3072 次元（`gemini-embedding-2`） |
| **DB ファイルサイズ** | 約 790 MB（SQLite WAL モード） |
| **VPS 空きメモリ余力** | 約 5.0 GiB / 11 GiB（Plane + Joplin Server + Hermes + unified-kb 共存時） |
| **定常差分同期時間** | 変更なし時 0.1 秒未満（API 課金ゼロ） |
