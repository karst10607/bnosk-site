---
sidebar_position: 1
title: アーキテクチャ・ポートフォリオ概要
---

# アーキテクチャ・ポートフォリオ概要

**Howard Wu のドキュメント＆ポートフォリオ**へようこそ。本サイトは **Docs as Code** ワークフローで運用している技術ドキュメントおよびシステム構築事例集です。

## 本サイトの仕組み（Docs as Code パイプライン）

すべての記事はプレーンな Markdown（`.md` / `.mdx`）として Git でバージョン管理され、Mermaid 図解をネイティブ描画します。Push や Pull Request ごとに GitHub Actions が TypeScript 型チェック・ビルド・リンク切れ検証（Broken Links）を自動実行し、静的サイトとして自動公開されます。

```mermaid
flowchart LR
    Edit["ローカルで Markdown・Mermaid を編集"] --> PR["Git Push / Pull Request"]
    PR --> CI["GitHub Actions CI（型チェック + ビルド + リンク切れ検証）"]
    PR --> Preview["PR プレビュー URL（Cloudflare Pages）"]
    CI --> Merge["レビュー後に main へマージ"]
    Merge --> Prod["グローバル CDN / GitHub Pages へ自動公開"]
```

## 掲載コンテンツ一覧

- **[事例：単一 ARM VPS で構築する 24時間マルチモーダル知識ベース（SQLite-vec + Joplin + Hermes）](/docs/case-studies/vps-sqlite-vec-hermes)**
  - アーキテクチャ選定、Postgres 読み取り専用直結による 17 GB 削減、CJK 2-gram FTS5、50 倍バッチ埋め込み、Telegram 最小権限化、元画像配信までを詳説。
- **[設計仕様：MCP Streamable HTTP 分離と暗号化リモート接続](/docs/case-studies/mcp-streamable-http-design)**
  - `stdio` から `Streamable HTTP` への移行構成、定数時間 Bearer Token 認証シーケンス、Tailscale / Caddy HTTPS 構成比較、`systemd` テンプレートを掲載。
- **[GRC 事例：AI エージェントガバナンス（ISO/IEC 42001・ISO 27001・NIST AI RMF）](/docs/case-studies/ai-governance-iso42001-control-matrix)**
  - 実装済み 8 つの技術的統制を国際標準へマッピングした GRC-as-Code リファレンス。AI システム台帳、Mermaid 信頼境界図、AI 影響評価（AIIA）を収録。
- **[デプロイガイド：GitHub Actions CI と Cloudflare Pages 公開手順](/docs/guides/deploy-cloudflare-ci)**
  - GitHub 連携、リンク切れゼロの自動検証、独自ドメイン切り替えまでの実務手順書。
- **[技術ノート：MCP トランスポート設計 — stdio vs Streamable HTTP](/blog/mcp-stdio-vs-streamable-http)**
  - 常駐 AI Gateway と独立 MCP Server を分離する運用上の勘所とホットリロードの境界を解説。
