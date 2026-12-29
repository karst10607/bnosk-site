---
slug: mcp-stdio-vs-streamable-http
title: "MCP Field Notes: Moving from stdio to Streamable HTTP for Zero-Downtime Restarts & Encrypted Multi-Device Access"
authors: [koto]
tags: [mcp, ai-infra, docs-as-code]
date: 2026-12-27
---

While attaching my self-hosted `SQLite-vec` multimodal knowledge base (`unified-kb`) to an always-on VPS AI assistant (Hermes Agent), I hit an annoying operational bottleneck: **every tweak to search code or MCP tools forced a full Telegram Gateway restart and a 30–40 second reconnect.**

This post summarizes the practical trade-offs between `stdio` and `Streamable HTTP` MCP transports, how to encrypt remote access safely, and why certain changes still require starting a fresh chat (`/new`).

{/* truncate */}

## 1. Comparing MCP Transport Modes

```mermaid
flowchart LR
    subgraph ModeA["Mode A: stdio (Tightly Coupled Subprocess)"]
        GW1["Hermes Gateway"] -->|"stdin / stdout pipe"| Py1["unified-kb Subprocess"]
    end

    subgraph ModeB["Mode B: Streamable HTTP (Standalone Daemon)"]
        GW2["Hermes Gateway"] -->|"127.0.0.1:8765/mcp"| Svc["unified-kb Service (systemd/Docker)"]
        PC["Remote Desktop IDE"] -->|"Tailscale or Caddy HTTPS + Bearer Token"| Svc
    end
```

| Dimension | `stdio` (Default Local Mode) | `Streamable HTTP` (Standalone Service) |
| :--- | :--- | :--- |
| **Setup Complexity** | Minimal (no ports or auth; spawned by host agent) | Moderate (`systemd`/Docker daemon + auth middleware) |
| **Hot Reload on Code Changes** | Editing `.py` requires restarting the host gateway | **1-second `unified-kb` restart; Telegram stays online** |
| **Multi-Client Sharing** | Single host only | **Co-located Hermes + multiple remote desktop IDEs share one service** |
| **Network Security** | Local OS pipe only | Must bind loopback/Tailscale or sit behind Caddy HTTPS + `Bearer Token` |

---

## 2. Why Do Some Changes Still Require `/new` in Telegram?

Even after decoupling `unified-kb` into a standalone `Streamable HTTP` service, there are two distinct runtime boundaries:

```mermaid
sequenceDiagram
    participant U as User (Telegram)
    participant H as Hermes Session
    participant M as unified-kb (Streamable HTTP)

    Note over H,M: Case 1: Search ranking updates or new synced notes
    M-->>M: 1s restart or background write to knowledge.db
    U->>H: Keep chatting in existing thread (no /new needed)
    H->>M: Call existing unified_search tool
    M-->>H: Immediately returns updated results

    Note over H,M: Case 2: New tool schemas / SOUL.md edits / Model switch
    U->>H: Send /new for a clean session
    H->>M: Handshake & load newly added tool definitions (e.g. get_images)
```

1. **No `/new` needed**: 30-minute incremental note/image syncs, search filter fixes, ranking tweaks, or thumbnail sizing—existing chats pick up the improvements immediately.
2. **`/new` needed**: Adding or renaming MCP tool schemas (e.g., introducing `get_images`), editing `SOUL.md` instructions, or clearing stale assumptions from a long conversation context.

---

## 3. Practical Encryption Patterns for Remote Access

Never expose an unauthenticated MCP HTTP port to the public internet. Two clean production options:

1. **Tailscale Private Mesh (Split Tunnel) + Bearer Token**:
   - Zero open public ports on the VPS firewall; invisible to internet scanners.
   - Only `100.x.y.z` traffic routes over WireGuard, leaving regular desktop browsing unaffected.
2. **Caddy Auto-HTTPS + Constant-Time Bearer Token**:
   - Great when you do not want to install a VPN client on every device—expose a dedicated subdomain (e.g., `https://kb.example.com/mcp`) via Caddy and validate `Authorization: Bearer <token>` with `hmac.compare_digest` in ASGI middleware.

---

## 4. Takeaways

- **Single-machine prototyping**: Start with `stdio` for zero networking overhead.
- **Multi-device production workflows**: Extract MCP into a standalone `Streamable HTTP` service (`127.0.0.1` for local agents, Tailscale/HTTPS for remote laptops) and combine it with least-privilege toolsets (no `terminal` / `execute_code` on Telegram) for clean security and fast iteration.
