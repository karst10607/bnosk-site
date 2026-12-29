---
sidebar_position: 1
title: ARM VPS Multimodal Knowledge Hub & 24/7 AI Assistant
description: Building a 3072-dim SQLite-vec personal knowledge hub with read-only Joplin Server Postgres access, MCP, and Hermes Agent on a single ARM VPS
---

# Building a 24/7 Multimodal Personal Knowledge Hub on a Single ARM VPS (SQLite-vec + Joplin + Hermes)

## 1. Background & Pain Points

Working across multiple desktops (macOS / Linux / Windows) and mobile devices reveals three persistent gaps between note-taking apps and project trackers:

1. **Weak Cross-Modal & Cross-Lingual Search**: Standard note apps struggle with CJK word segmentation, text inside images (OCR / visual semantics), and cross-lingual queries (e.g., querying English articles or Japanese PDFs in Traditional Chinese).
2. **Cold vs. Hot Data Pollution**: Dumping thousands of historical web clips into an issue tracker like Plane creates massive noise, while keeping active work in static notes lacks workflow states and issue tracking.
3. **Offline Laptop Bottleneck**: Running a vector database and AI agent on a personal laptop means mobile queries stop working the moment the laptop sleeps or shuts down.

### Core Strategy: Hot/Cold Separation + Single 24/7 Cloud Hub

- **Joplin (Cold Archive)**: Stores the complete archive of historical notes, screenshots, photos, and PDFs.
- **Plane (Hot Workbench)**: Holds active project Work Items and Pages so AI agents can pick up tasks and update progress.
- **Oracle Cloud ARM VPS (2 OCPU / 12 GB RAM)**: Consolidates the vector database (`SQLite-vec` + `FTS5`), incremental sync cron, and 24/7 Telegram AI assistant (`Hermes Agent`) on a single server, leaving all laptops and phones as thin clients.

---

## 2. System Architecture

```mermaid
flowchart TB
    subgraph Clients["Multi-Device Clients (Mac / Linux / Win10 / Mobile)"]
        JApp["Joplin App (Normal Sync)"]
        TG["Telegram (24/7 Q&A & Photos)"]
        IDE["Desktop AI IDE (Deep Coding & Edits)"]
    end

    subgraph VPS["Oracle Cloud ARM64 VPS (Ubuntu 24.04, 2 OCPU / 12GB)"]
        Caddy["Caddy (Auto HTTPS + /open/ Redirector)"]
        JServer["Joplin Server + PostgreSQL"]
        Plane["Plane (Work Items + Pages)"]

        subgraph UKB["unified-kb Retrieval Engine"]
            Cron["30-Min Incremental Sync (flock)"]
            DB["knowledge.db (SQLite WAL + vec0 3072d + CJK FTS5)"]
            MCP["MCP Server (unified_search / get_document / get_images)"]
        end

        Hermes["Hermes Agent (systemd, No-Shell Sandbox Policy)"]
    end

    subgraph Cloud["Google AI Studio"]
        GemEmbed["gemini-embedding-2 (3072-dim Multimodal)"]
        GemLLM["gemini-3.8-flash (Reasoning & Vision)"]
    end

    JApp -->|"HTTPS Sync"| Caddy
    Caddy --> JServer
    JServer -->|"Read-Only Direct Query (Saves 17 GB)"| Cron
    Plane -->|"Local REST API"| Cron
    Cron -->|"50-Item Batch / Image Resize / 6-Page PDF Slices"| GemEmbed
    Cron -->|"SHA-256 Incremental Upsert"| DB
    DB --> MCP

    TG <-->|"Long Polling (No Inbound Port)"| Hermes
    Hermes <--> GemLLM
    Hermes -->|"MCP stdio / HTTP"| MCP
    Hermes -.->|"Plane MCP (Issues / Updates)"| Plane
    IDE -.->|"Encrypted Remote MCP (Tailscale / HTTPS)"| MCP
```

---

## 3. Six Key Engineering Decisions (and Pitfalls Avoided)

### Decision 1: Read-Only Direct Access to Joplin Server PostgreSQL (Saved 17 GB Disk)
The original plan installed a headless Joplin CLI client on the VPS, which immediately exposed two major drawbacks:
- Duplicating ~17 GB of images and attachments on the very same server.
- Maintaining sync credentials and client-side lock migrations (e.g., Note Lock sync migration errors).

Switching to a **`default_transaction_read_only = on`** connection directly against the co-located Joplin Server PostgreSQL (`public.items` stores note metadata as structured JSON, while binary blobs are streamed on demand via `.resource/<id>`) achieved:
- **Zero sync passwords, zero client overhead, and 17 GB of disk saved**.
- **Sub-100ms incremental checks**: unchanged images (~20,000 files) are skipped purely via timestamp and size comparison without reading binary payloads.

### Decision 2: CJK 2-Gram SQLite FTS5 + Native `sqlite-vec` Pre-Filtering
- SQLite's built-in `unicode61` tokenizer relies on whitespace and misses unspaced CJK phrases, while `trigram` misses 2-character CJK words (such as city names or short nouns). A lightweight Python hybrid tokenizer (preserving Latin words while expanding contiguous CJK runs into overlapping 2-grams) combined with **RRF (Reciprocal Rank Fusion)** delivers accurate CJK + English hybrid search on ARM64 with zero native C extensions.
- Because text chunks (~25,000) outnumber image chunks in global KNN, post-filtering caused image-only searches to return zero hits. Switching to `sqlite-vec`'s native pre-filter (`AND rowid IN (SELECT id FROM chunks WHERE modality = ?)`) restored 100% recall for modality-filtered queries.

### Decision 3: Multimodal Batch Embedding & Deterministic PDF Hashing
- **50x Text Throughput**: Wrapping 50 text chunks as individual `types.Content` objects per `gemini-embedding-2` batch call (with per-item retry fallback) embedded 4,700+ notes (~25,000 chunks) in 3072 dimensions within minutes.
- **Image Bandwidth Optimization**: Filtering out `< 10 KB` icons and resizing the longest edge to `<= 1536px` in memory with Pillow cut upload payload by ~80% while preserving OCR and visual fidelity.
- **Deterministic PDF Hashing**: Splitting PDFs into 6-page chunks with `pymupdf` embeds dynamic creation timestamps in temporary PDF bytes, causing unnecessary re-embedding on every sync. Hashing the source PDF fingerprint plus page range fixed incremental skipping to 100%.

### Decision 4: Telegram Least-Privilege Hardening (No Shell / Code Execution)
Because this VPS hosts live Joplin and Plane databases, Telegram's `platform_toolsets` is explicitly restricted to assistant and controlled MCP tools (`web`, `vision`, `memory`, `cronjob`, plus scoped MCP servers). **`terminal`, `execute_code`, and `file` are completely removed**, neutralizing accidental shell execution or indirect prompt injection.

### Decision 5: Native Original Photo Delivery in Telegram via MCP `ImageContent`
Mobile Telegram's in-app browser frequently strips query parameters on custom `joplin://` deep links. Adding a `get_images(resource_ids)` MCP tool (capped at 4 images per turn to avoid flooding) returning standard MCP `ImageContent` enables:
1. Hermes to cache the images locally and visually inspect them with the multimodal model before answering.
2. Delivering crisp original photos inline in Telegram via `MEDIA:<path>`, alongside a web redirect link (`https://notes.example.com/open/<id>`) and the original clipped URL (`source_url`).

### Decision 6: Embed Once, Physically Slice for Role-Based Bots
For future shared bots (e.g., family or collaborators), rather than relying on fragile prompt instructions for access control, SQLite's single-file design enables **physical database slicing**:
- Pay the embedding API cost once into the master `knowledge.db`.
- A scheduled SQL script copies only allowlisted notebooks (excluding `sensitive`-tagged notes) together with their precomputed vectors into a separate `family.db` in under 1 second—zero extra API cost and 100% physical isolation.

---

## 4. Production Metrics

| Metric | Measured Result |
| :--- | :--- |
| **Total Indexed Chunks** | 46,385 chunks (4,744 text notes + 19,695 images + 1,965 PDF slices) |
| **Vector Dimensions** | 3072-dim (`gemini-embedding-2`) |
| **Single-File DB Size** | ~790 MB (SQLite WAL mode) |
| **VPS Free RAM Headroom** | ~5.0 GiB / 11 GiB (co-hosting Plane + Joplin Server + Hermes + unified-kb) |
| **Incremental Sync Latency** | < 0.1s when unchanged, zero API spend |
