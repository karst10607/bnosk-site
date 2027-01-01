---
sidebar_position: 1
title: 架構與作品集總覽
---

# 架構與作品集總覽

歡迎來到 **Howard Wu 的技術文件與作品集**。這裡是採用 **Docs as Code** 工作流維護的技術文件與系統實戰案例庫。

## 本站如何運作（Docs as Code 流程）

所有文章皆為純 Markdown（`.md` / `.mdx`），透過 Git 版本控管、Mermaid 即時繪製架構圖，並由 GitHub Actions 在每次 Pull Request 自動檢查語法、TypeScript 型別與站內斷鏈（Broken Links），合併後由 Cloudflare Pages 自動建置上線：

```mermaid
flowchart LR
    Edit["本地編輯 Markdown 與 Mermaid"] --> PR["Git Push / Pull Request"]
    PR --> CI["GitHub Actions CI（Typecheck + Build + 斷鏈檢查）"]
    PR --> Preview["Cloudflare Pages PR 預覽網址"]
    CI --> Merge["審閱通過 Merge 至 main"]
    Merge --> Prod["Cloudflare Pages 全球 CDN 自動上線"]
```

## 目前收錄內容

- **[實戰案例：單台 ARM VPS 打造 24H 多模態知識庫（SQLite-vec + Joplin + Hermes）](/docs/case-studies/vps-sqlite-vec-hermes)**
  - 完整記錄從架構取捨、資料庫直連省下 17 GB 空間、中文 FTS5 2-gram 分詞、50 倍批次嵌入，到 Telegram 權限硬化與原圖回傳的實作細節。
- **[設計規格：MCP Streamable HTTP 解耦與加密遠端連線](/docs/case-studies/mcp-streamable-http-design)**
  - 包含 `stdio` → `Streamable HTTP` 演進架構圖、Bearer Token 安全驗證時序圖、Tailscale / Caddy 雙拓撲對比與 `systemd` 設定範本。
- **[GRC 實戰：AI Agent 治理與 ISO/IEC 42001 / ISO 27001 / NIST AI RMF 控制矩陣](/docs/case-studies/ai-governance-iso42001-control-matrix)**
  - 將自架 AI 系統中 8 項已實作的技術護欄直接對映國際標準與稽核證據，含 AI 系統盤點清冊、Mermaid 信任邊界圖與 AI 系統影響評估（AIIA）。
- **[部署指南：GitHub Actions CI 與 Cloudflare Pages 上線步驟](/docs/guides/deploy-cloudflare-ci)**
  - 本站從本地推上 GitHub、自動檢查斷鏈到自訂網域切換的操作手冊。
- **[技術筆記：MCP 傳輸架構 — stdio vs Streamable HTTP](/blog/mcp-stdio-vs-streamable-http)**
  - 部落格視角整理常駐 AI Gateway 與獨立 MCP Server 的維運心得與熱更新邊界。
