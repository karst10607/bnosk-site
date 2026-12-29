---
sidebar_position: 2
title: MCP Streamable HTTP Decoupling & Encrypted Remote Access Spec
description: Refactoring a custom MCP server from a tightly coupled stdio subprocess into a standalone Streamable HTTP service with Bearer authentication and multi-client sharing
---

# MCP Streamable HTTP Decoupling & Encrypted Remote Access Spec

This specification documents migrating a custom knowledge-base MCP server (`unified-kb`) from a single-host `stdio` subprocess into a **standalone `Streamable HTTP` daemon**, solving three operational bottlenecks at once:

1. **Zero-Disruption Hot Restarts**: Updating retrieval logic only requires a 1-second restart of the MCP daemon without forcing the always-on Telegram Gateway (Hermes) to disconnect and reconnect.
2. **Multi-Device Shared Brain**: Allows both the co-located 24/7 Telegram assistant (Hermes) and remote desktop AI IDEs (Antigravity IDE / CLI) to query the exact same 3072-dim `SQLite-vec` database.
3. **End-to-End Encryption & Minimal Exposure**: Remote connections traverse an encrypted transport (Tailscale private mesh or Caddy auto-HTTPS) protected by constant-time `Bearer Token` verification.

---

## 1. Architecture Evolution (`stdio` → `Streamable HTTP`)

```mermaid
flowchart TB
    subgraph Before["Before: Tightly Coupled stdio Subprocess"]
        TG1["Telegram"] --> H1["Hermes Gateway"]
        H1 -->|"stdin/stdout (Code edits require Gateway restart)"| M1["unified-kb Subprocess"]
        M1 --> DB1["knowledge.db"]
        PC1["Remote Desktop IDE"] -.->|"Cannot share directly"| M1
    end

    subgraph After["After: Standalone Streamable HTTP Service"]
        TG2["Telegram"] --> H2["Hermes Gateway"]
        H2 -->|"Loopback 127.0.0.1:8765/mcp"| Svc["unified-kb (systemd / Docker Daemon)"]
        PC2["Mac / Linux / Win10 IDEs"] -->|"Tailscale 100.x.y.z or Caddy HTTPS + Bearer Token"| Svc
        Svc --> DB2["knowledge.db (SQLite WAL Mode)"]
        Cron["30-Min Cron Sync (flock)"] -->|"WAL Concurrent Writes"| DB2
    end
```

### Key Design Trade-Offs

| Aspect | `stdio` Mode | `Streamable HTTP` Mode |
| :--- | :--- | :--- |
| **Process Lifecycle** | Tied to host agent; code edits restart the host | Independent `systemd` / Docker daemon; 1s restart with zero Telegram downtime |
| **Client Sharing** | Single host only | Co-located Hermes + multiple remote desktop IDEs simultaneously |
| **DB Concurrency** | Single reader connection | SQLite `WAL` + `busy_timeout=5000` for lock-free concurrent reads and writes |
| **Network Security** | None (OS pipe) | Private interface binding + ASGI `Bearer Token` middleware + `/healthz` probe |

---

## 2. Authentication & Request Sequence

Every remote tool call (`unified_search`, `get_images`, etc.) passes through an encrypted tunnel and ASGI auth middleware. Missing or invalid `Authorization` headers are rejected with `401 Unauthorized` before touching the MCP layer:

```mermaid
sequenceDiagram
    participant Client as Remote IDE / Antigravity
    participant Tunnel as Encrypted Transport (Tailscale or Caddy HTTPS)
    participant Auth as ASGI BearerAuth Middleware
    participant MCP as FastMCP / MCPServer (/mcp)
    participant DB as knowledge.db (SQLite-vec + FTS5)

    Client->>Tunnel: POST /mcp + Authorization: Bearer <64-char-token>
    Tunnel->>Auth: Decrypt & forward to 127.0.0.1:8765/mcp
    Auth->>Auth: hmac.compare_digest() constant-time verification

    alt Invalid or missing token
        Auth-->>Client: HTTP 401 Unauthorized (zero data access)
    else Verified
        Auth->>MCP: Dispatch JSON-RPC Tool Call (unified_search)
        MCP->>DB: WAL read-only query (vec0 pre-filter + CJK FTS5 + RRF)
        DB-->>MCP: Return concise snippets, links, and resource_id
        MCP-->>Client: Streamable HTTP response
    end
```

---

## 3. Remote Encrypted Transport Options

```mermaid
flowchart LR
    subgraph Opt1["Option A: Tailscale Split Tunnel (Maximum Privacy)"]
        DevA["Laptop / Phone (100.x.y.a)"] -->|"WireGuard P2P (Normal internet unaffected)"| VPSA["VPS Tailscale NIC (100.x.y.b:8765)"]
        VPSA --> SvcA["unified-kb + Bearer Token"]
    end

    subgraph Opt2["Option B: Caddy HTTPS Subdomain (No VPN Client Needed)"]
        DevB["Any Device with Antigravity"] -->|"TLS 1.3 HTTPS"| CaddyB["Caddy (https://kb.example.com/mcp)"]
        CaddyB -->|"reverse_proxy 127.0.0.1:8765"| SvcB["unified-kb + Bearer Token"]
    end
```

- **Option A (Tailscale Split Tunnel)**: Opens **zero public firewall ports** on the VPS, making the service invisible to public port scanners while leaving normal browsing traffic untouched.
- **Option B (Caddy HTTPS + Bearer Token)**: Requires no VPN software on client devices—just paste the endpoint URL and token into `mcp_config.json`.

---

## 4. Reference Configuration Templates

### A. VPS `systemd` Service (`/etc/systemd/system/unified-kb-mcp.service`)

> Note: Uses dedicated port `8765` to avoid colliding with co-located services on `8080`, bound strictly to loopback or a private Tailscale interface.

```ini
[Unit]
Description=Unified KB MCP Server (Streamable HTTP)
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=ubuntu
WorkingDirectory=/opt/unified-kb
EnvironmentFile=/opt/unified-kb/.env
Environment=UNIFIED_KB_ENV_FILE=/opt/unified-kb/.env
ExecStart=/opt/unified-kb/.venv/bin/python -m src.mcp_server --transport streamable-http --host 127.0.0.1 --port 8765
Restart=always
RestartSec=5
MemoryMax=512M

[Install]
WantedBy=multi-user.target
```

### B. ASGI Auth Middleware & Health Probe (`src/mcp_server.py`)

- `/healthz`: Lightweight liveness endpoint returning `{"status": "ok"}` without exposing internal metadata.
- `/mcp`: Enforces `Authorization: Bearer <MCP_BEARER_TOKEN>` using `hmac.compare_digest` to prevent timing side-channels.

### C. Client Connections (Co-Located Hermes & Remote IDE)

**1. Co-located Hermes (loopback only, never leaves the host)**:
```bash
hermes mcp add unified_kb http://127.0.0.1:8765/mcp
```

**2. Remote Desktop Antigravity (`mcp_config.json`)**:
```json
{
  "mcpServers": {
    "unified-kb": {
      "serverUrl": "https://kb.example.com/mcp",
      "headers": {
        "Authorization": "Bearer <your-64-char-random-token>"
      }
    }
  }
}
```

---

## 5. Change Boundary Matrix (When Is `/new` Still Needed?)

| Type of Change | Restart `unified-kb`? | Restart Hermes? | Send `/new` in Telegram? |
| :--- | :---: | :---: | :---: |
| 30-minute incremental note/image sync | No | No | **No** |
| Ranking tweaks / FTS5 tokenizer / thumbnail sizing | Yes (1s) | **No** | **No** |
| Adding or removing MCP tool names (e.g., `get_images`) | Yes (1s) | No (auto-rediscovered) | **Yes** (existing sessions keep cached tool lists) |
| Editing `SOUL.md` or switching default LLM model | No | Depends on setting | **Yes** |

---

## 6. Production Rollout Notes

Key verification findings from deploying this migration on an ARM64 Ubuntu 24.04 VPS (sanitized):

1. **`systemd` `EnvironmentFile=` Override Gotcha**
   - Placing both `EnvironmentFile=.env` (containing local dev default `MCP_TRANSPORT=stdio`) and `Environment=MCP_TRANSPORT=streamable-http` caused `EnvironmentFile=` to win. The server launched in `stdio` mode, hit immediate EOF under systemd, and exited cleanly (`Deactivated successfully`).
   - **Fix**: Added explicit CLI flags (`--transport streamable-http --host 127.0.0.1 --port 8765`) to `src/mcp_server.py` so CLI arguments always take highest precedence over `.env`.
2. **Security Boundary Verification**
   - `ss -tlnp` confirmed listening strictly on `127.0.0.1:8765` (zero public exposure).
   - `GET /healthz` returned `HTTP 200 {"status":"ok"}`.
   - Unauthenticated `POST /mcp` returned `HTTP 401 Unauthorized`.
   - Co-located Hermes with `Authorization: Bearer ${TOKEN}` completed handshake in under 2 seconds and discovered all 4 tools (`unified_search`, `get_document`, `kb_stats`, `get_images`).
3. **Operational Impact**
   - Iterating on search or image retrieval now takes a 1–2 second `systemctl restart unified-kb-mcp` instead of a 40-second graceful Telegram gateway drain and reconnect.
