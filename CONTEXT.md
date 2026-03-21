---
name: YouTube Video Tracker project
description: Full-stack Node.js app for tracking YouTube videos with Tailscale Funnel for remote access from phone
type: project
---

## YouTube Video Tracker

**Location:** `C:/Users/Mandzukov/claude projects/youtube video watcher/`

**Stack:** Node.js + Express + SQLite (better-sqlite3) + vanilla HTML/CSS/JS

**Features:**
- Paste YouTube URL → auto-fetches title, channel, duration, and publish date via oEmbed + YouTube Data API v3
- Multi-category tagging (videos can belong to multiple categories simultaneously)
- AND-based filtering (selecting "Watched" + "Claude" shows only videos in BOTH)
- Custom categories (default: Not Watched, Watching, Watched — user can add/edit/delete)
- Tag chips on each video card to toggle categories on/off
- Add comments per video
- Click video to open in browser
- Export/Import data as JSON v2 (preserves videos + categories + assignments)
- Backward-compatible import of v1 format (single status → category)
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
- `src/services/youtube.js` — oEmbed metadata + YouTube Data API v3 duration fetcher
- `.env` — YouTube API key (gitignored, never commit)
- `src/middleware/auth.js` — password auth (token-based)
- `src/db/` — connection + migrations (auto-seeds 3 default categories)
- `public/` — frontend (HTML, CSS, JS)
- `data/` — SQLite database (gitignored)
- `start.bat` — launcher (auto-minimizes CMD, starts server + Tailscale Funnel)

**Database schema:**
- `videos` — id, url, video_id, title, channel_name, comment, duration, published_at, created_at
- `categories` — id, name, color, is_default, created_at
- `video_categories` — video_id, category_id (junction table for many-to-many)
- Default categories seeded on first run: Not Watched, Watching, Watched

**GitHub repo:** `https://github.com/stefce221/youtube-video-tracker`

**Why:** User wants to track YouTube videos from both PC and phone. Chose self-hosted over cloud to keep data local and avoid costs.

**YouTube API key:**
- Google Cloud project: `nanobanana pro` (project ID: `gen-lang-client-0469531450`)
- API key stored in `.env` as `YOUTUBE_API_KEY` (gitignored)
- YouTube Data API v3 enabled in Google Cloud Console
- Free tier: 10,000 quota units/day (each video lookup = 1 unit)
- Used to fetch video duration (ISO 8601 → formatted like "5:23" or "1:02:03")

**How to apply:** When working on this project, the server runs locally and is exposed via Tailscale Funnel. Any changes to the port or server config need the Funnel reconfigured. The SQLite DB is in `data/` and is gitignored — never delete it, that's the user's video data.

---

## ⚠️ MANDATORY: Keep This File Updated

**EVERY time you make changes to this project (new features, schema changes, config changes, new files, etc.), you MUST update this CONTEXT.md file before finishing the task.** This is the single source of truth for future sessions. If you don't update it, the next session starts blind.

Checklist after any change:
- [ ] Features list updated
- [ ] File structure updated (if new files added)
- [ ] Database schema updated (if tables/columns changed)
- [ ] Remote access / infra notes updated (if deployment changed)
- [ ] Any new passwords, URLs, or config noted
