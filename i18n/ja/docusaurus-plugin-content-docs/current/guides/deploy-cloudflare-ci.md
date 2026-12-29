---
sidebar_position: 1
title: CI/CD と Cloudflare Pages デプロイガイド
description: GitHub Actions によるリンク切れ自動検証と Cloudflare Pages での無料公開・独自ドメイン設定手順
---

# CI/CD と Cloudflare Pages デプロイガイド

本リポジトリには `.github/workflows/ci.yml` が同梱されており、3 ステップで **Docs as Code** の自動公開パイプラインを稼働できます。

## 1. GitHub へプッシュ（CI 品質ゲート自動実行）

プロジェクトディレクトリ（`bnosk-site`）で以下を実行します：

```bash
git init
git add .
git commit -m "chore: bootstrap Docusaurus portfolio and VPS case study"
git branch -M main
git remote add origin https://github.com/karst10607/bnosk-site.git
git push -u origin main
```

`push` または **Pull Request** のたびに、GitHub Actions が自動で以下を検証します：
1. `npm ci`
2. `npm run typecheck`（TypeScript 型検証）
3. `npm run build`（Markdown・Mermaid・多言語 i18n ビルド、および `onBrokenLinks: 'throw'` による**リンク切れゼロ保証**）

## 2. オプション：Cloudflare Pages 連携（PR プレビュー ＋ サーバーレス関数）

1. Cloudflare Dashboard → **Workers & Pages** → **Create** → **Pages** → **Connect to Git** を開く。
2. `bnosk-site` リポジトリを選択し、以下を設定：
   - **Framework preset**：`Docusaurus`
   - **Build command**：`npm run build`
   - **Build output directory**：`build`
   - **Environment variable**：`NODE_VERSION` = `22`（または `24`）
3. **Save and Deploy** を押すと約 1 分で公開 URL（`https://bnosk-site.pages.dev`）が発行されます。
4. **PR プレビュー運用**：ブランチを切って PR を作成するだけで専用のプレビュー URL が自動発行され、マージ前に Mermaid 図やスマホ表示を確認できます。

## 3. 独自ドメインの紐付け（既存サイトへの影響ゼロ）

- **移行期（サブドメイン先行）**：Cloudflare Pages の **Custom domains** に `docs.bnosk.co` を紐付ければ、既存の `www.bnosk.co` へ一切影響せずに運用開始できます。
- **本番切り替え**：メインサイトへ切り替える際は、`docusaurus.config.ts` の `url` と `baseUrl: '/'` を更新して DNS を Cloudflare Pages へ向けるだけで完了します。
