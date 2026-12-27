# BnosK Studio & Docs

以 **Docusaurus + Mermaid + GitHub Actions CI + Cloudflare Pages** 建置的個人履歷、接案作品集與 Docs as Code 技術文件站。

## 本地開發與預覽

```bash
npm install
npm start
```

開啟 `http://localhost:3000` 即時預覽（支援深淺色自動跟隨與 Mermaid 圖表即時渲染）。

## 本地驗證（與 GitHub Actions CI 相同）

```bash
npm run typecheck
npm run build
```

## 目錄結構

- `src/pages/index.tsx` — 首頁（履歷門面與精選作品）
- `src/pages/resume.md` — 履歷與接案服務頁（純 Markdown，直接改文字即可更新）
- `docs/case-studies/` — 系統架構實戰案例（含 Mermaid 架構圖）
- `docs/guides/` — CI/CD 與部署操作指南
- `blog/` — 技術筆記與實戰分享文章
- `.github/workflows/ci.yml` — 每次 Push / PR 自動執行 TypeScript 檢查與零斷鏈建置驗證
