---
name: YouTube Video Tracker project
description: Full-stack Node.js app for tracking YouTube videos with Tailscale Funnel for remote access from phone
type: project
---

## YouTube Video Tracker

**Location:** `C:/Users/Mandzukov/claude projects/youtube video watcher/`

**Stack:** Node.js + Express + SQLite (better-sqlite3) + vanilla HTML/CSS/JS

**Features:**
- Paste YouTube URL → auto-fetches title + channel via oEmbed API
- Custom categories (default: Not Watched, Watching, Watched — user can add/edit/delete)
- Add comments per video
- Click video to open in browser
- Export/Import data as JSON (preserves videos + categories)
- Password-protected login (password: `dsa`, token-based session auth)
- Dark theme, mobile responsive

**How to run:** Double-click `start.bat` — starts server on port 3000, opens browser, starts Tailscale Funnel

**Remote access via Tailscale Funnel:**
- Permanent URL: `https://desktop-iratncs.tail26fa7e.ts.net/`
- Tailscale installed at `C:/Program Files/Tailscale/`
- Funnel command: `tailscale funnel --bg 3000`
- User's Tailscale account: smandzuov@gmail.com (Google login)
- Tailscale is also installed on user's phone for WiFi access (direct WiFi DNS didn't resolve the ts.net domain)

**File structure:**
- `src/server.js` — Express app entry point
- `src/routes/videos.js` — Video API routes (CRUD + export/import)
- `src/routes/categories.js` — Category API routes (CRUD)
- `src/services/video-store.js` — SQLite video data layer
- `src/services/category-store.js` — SQLite category data layer
- `src/services/youtube.js` — oEmbed metadata fetcher
- `src/middleware/auth.js` — password auth (token-based)
- `src/db/` — connection + migrations (auto-seeds 3 default categories)
- `public/` — frontend (HTML, CSS, JS)
- `data/` — SQLite database (gitignored)
- `start.bat` — launcher (auto-minimizes CMD, starts server + Tailscale Funnel)

**Why:** User wants to track YouTube videos from both PC and phone. Chose self-hosted over cloud to keep data local and avoid costs.

**How to apply:** When working on this project, the server runs locally and is exposed via Tailscale Funnel. Any changes to the port or server config need the Funnel reconfigured. The SQLite DB is in `data/` and is gitignored — never delete it, that's the user's video data.
