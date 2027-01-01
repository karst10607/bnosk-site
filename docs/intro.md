---
sidebar_position: 1
title: Architecture & Portfolio Overview
---

# Architecture & Portfolio Overview

Welcome to **Howard Wu's Docs & Portfolio** — a technical documentation hub and architecture case-study library maintained with a **Docs as Code** workflow.

## How This Site Works (Docs as Code Pipeline)

All articles live as plain Markdown (`.md` / `.mdx`) under Git version control with native Mermaid diagrams. Every push and Pull Request triggers GitHub Actions to validate TypeScript types, Markdown/Mermaid compilation, and zero broken links before automatic static deployment:

```mermaid
flowchart LR
    Edit["Edit Markdown & Mermaid locally"] --> PR["Git Push / Pull Request"]
    PR --> CI["GitHub Actions CI (Typecheck + Build + Link Check)"]
    PR --> Preview["PR Preview URL (Cloudflare Pages)"]
    CI --> Merge["Review & Merge to main"]
    Merge --> Prod["Auto Deploy to Global CDN / GitHub Pages"]
```

## Featured Content

- **[Case Study: 24/7 Multimodal Personal Knowledge Hub on a Single ARM VPS](/docs/case-studies/vps-sqlite-vec-hermes)**
  - End-to-end engineering walkthrough covering architecture trade-offs, read-only Postgres direct access saving 17 GB of disk space, CJK 2-gram FTS5 tokenization, 50x batch embeddings, Telegram least-privilege hardening, and native photo delivery.
- **[Design Spec: MCP Streamable HTTP Decoupling & Encrypted Remote Access](/docs/case-studies/mcp-streamable-http-design)**
  - Covers the `stdio` → `Streamable HTTP` migration architecture, constant-time Bearer Token verification sequence, Tailscale vs. Caddy HTTPS topologies, and production `systemd` templates.
- **[GRC Case Study: AI Agent Governance (ISO/IEC 42001, ISO 27001 & NIST AI RMF)](/docs/case-studies/ai-governance-iso42001-control-matrix)**
  - GRC-as-Code reference mapping 8 implemented technical controls to international AI & security standards, complete with an AI System Inventory, Mermaid trust-boundary diagram, and AI System Impact Assessment (AIIA).
- **[Deployment Guide: GitHub Actions CI & Cloudflare Pages](/docs/guides/deploy-cloudflare-ci)**
  - Practical checklist for pushing to GitHub, enforcing zero broken links, and switching to a custom domain.
- **[Tech Notes: MCP Transport Architecture — stdio vs. Streamable HTTP](/blog/mcp-stdio-vs-streamable-http)**
  - Operational lessons on decoupling always-on AI gateways from standalone MCP servers and knowing when hot reloads apply.
