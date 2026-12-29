---
sidebar_position: 1
title: CI/CD & Cloudflare Pages Deployment Guide
description: Enabling automated broken-link checks on GitHub Actions and deploying free static previews with custom domains on Cloudflare Pages
---

# CI/CD & Cloudflare Pages Deployment Guide

This repository ships with `.github/workflows/ci.yml` so you can run a full **Docs as Code** publishing pipeline in three steps.

## 1. Push to GitHub (Automated Quality Gates)

From your local project directory (`bnosk-site`):

```bash
git init
git add .
git commit -m "chore: bootstrap Docusaurus portfolio and VPS case study"
git branch -M main
git remote add origin https://github.com/karst10607/bnosk-site.git
git push -u origin main
```

On every `push` or **Pull Request**, GitHub Actions automatically runs:
1. `npm ci`
2. `npm run typecheck` (TypeScript verification)
3. `npm run build` (Markdown, Mermaid, multi-locale i18n, and **zero broken-link enforcement** via `onBrokenLinks: 'throw'`)

## 2. Optional: Connect Cloudflare Pages (PR Preview URLs + Serverless Functions)

1. Open Cloudflare Dashboard → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
2. Select the `bnosk-site` repository and configure:
   - **Framework preset**: `Docusaurus`
   - **Build command**: `npm run build`
   - **Build output directory**: `build`
   - **Environment variable**: `NODE_VERSION` = `22` (or `24`)
3. Click **Save and Deploy** to get an automatic global CDN URL (`https://bnosk-site.pages.dev`).
4. **PR Preview Workflow**: Every Pull Request automatically receives an isolated preview URL so you can review Mermaid rendering and mobile layout before merging to `main`.

## 3. Bind a Custom Domain (Zero Impact on Existing Sites)

- **Transition Phase (Subdomain First)**: Bind `docs.bnosk.co` under Cloudflare Pages **Custom domains** without touching any existing `www.bnosk.co` site.
- **Full Cutover**: When ready to make this your primary site, update `url` and `baseUrl: '/'` in `docusaurus.config.ts` and point DNS to Cloudflare Pages for a 5-minute cutover.
