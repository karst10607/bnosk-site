---
sidebar_position: 1
title: CI/CD 與 Cloudflare Pages 部署指南
description: 如何在 GitHub 啟用自動斷鏈檢查並透過 Cloudflare Pages 免費上線與綁定自訂網域
---

# CI/CD 與 Cloudflare Pages 部署指南

本專案已內建 `.github/workflows/ci.yml`，只需完成以下三步即可跑通完整的 **Docs as Code** 自動化發佈流程。

## 1. 推上 GitHub（自動觸發 CI 品質檢查）

在專案目錄 `/home/koto/bnosk-docs` 執行：

```bash
git init
git add .
git commit -m "chore: bootstrap Docusaurus portfolio and VPS case study"
git branch -M main
git remote add origin https://github.com/karst10607/bnosk-site.git
git push -u origin main
```

推上去後，每次 `push` 或開 **Pull Request**，GitHub Actions 都會自動執行：
1. `npm ci`
2. `npm run typecheck`（TypeScript 型別驗證）
3. `npm run build`（驗證 Markdown、Mermaid 語法與**零斷鏈檢查** `onBrokenLinks: 'throw'`）

## 2. 綁定 Cloudflare Pages（零維運自動部署）

1. 登入 Cloudflare Dashboard → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**。
2. 選擇你的 `bnosk-docs` 儲存庫，建置參數填寫：
   - **Framework preset**：`Docusaurus`
   - **Build command**：`npm run build`
   - **Build output directory**：`build`
   - **Environment variable**：`NODE_VERSION` = `22`（或 `24`）
3. 按下 **Save and Deploy**，約 1 分鐘後即可獲得免費預覽網址（`https://bnosk-docs.pages.dev`）。
4. **PR 預覽工作流**：之後只要開新分支寫文章並發 Pull Request，Cloudflare Pages 會自動產生專屬預覽網址，讓你先在手機與電腦確認 Mermaid 圖表排版，沒問題再 Merge 上線！

## 3. 綁定自訂網域（不影響現有 Blogspot）

- **過渡期（建議先用子網域）**：在 Cloudflare Pages 的 **Custom domains** 綁定 `docs.bnosk.co`，完全不動原本指向 Blogspot 的 `www.bnosk.co`。
- **正式切換主站**：日後準備取代 Blogspot 時，只需修改 `docusaurus.config.ts` 的 `url: 'https://www.bnosk.co'`，並將 DNS 紀錄改指向 Cloudflare Pages 即可 5 分鐘無痛切換。
