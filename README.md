# NEXUS — Personal Command Center

**NEXUS** is a private, local-first personal command center for organizing your career artifacts, cybersecurity journey, digital forensics labs, projects, certificates, resumes, skills, technical notes, learning paths, job applications, interview preparation, and central files.

---

## 1. Architecture & Stack

- **Frontend:** React + TypeScript + Vite + Tailwind CSS v4 + Lucide Icons + Framer Motion + `react-markdown` (`remark-gfm`)
- **Backend:** Python FastAPI + SQLAlchemy 2.0 + Pydantic v2 + Uvicorn
- **Database:** SQLite (`data/nexus.db`) with `WAL` journal mode and `PRAGMA foreign_keys=ON`
- **File Storage:** Local persistent filesystem (`data/vault/YYYY-MM/<uuid>_<filename>`) with SHA-256 deduplication and database metadata indexing (`vault_files`)
- **Backups:** Timestamped `.zip` archives (`data/backups/nexus_backup_<timestamp>.zip`) containing a hot SQLite snapshot (`nexus.db`), all Vault files (`vault/`), and `export.json`

### Why FastAPI + SQLite + Local Vault?
1. **True local persistence:** Data and uploaded files live on your computer outside browser storage (`localStorage` is never used as a database) and survive refreshes, browser restarts, and laptop reboots.
2. **Zero external DB setup:** SQLite requires no daemon, yet SQLAlchemy models cleanly migrate to PostgreSQL (`DATABASE_URL`) and Vault storage cleanly swaps to S3/R2 in the future.
3. **Zero-duplication file linking:** Certificates, resumes, cover letters, and project attachments reference `VaultFile.id` instead of duplicating files on disk.

---

## 2. Directory Layout

```text
.
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI app + SPA static serving + startup seeding
│   │   ├── config.py            # Paths & NEXUS_* environment settings
│   │   ├── database.py          # SQLAlchemy engine, WAL & FK pragmas
│   │   ├── models.py            # 18 relational tables
│   │   ├── schemas.py           # Pydantic request/response models
│   │   ├── seed.py              # Initial draft projects, skills, paths, snippets
│   │   ├── routers/             # core, career, knowledge, vault_backup APIs
│   │   └── services/            # vault_service.py & backup_service.py
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── context/             # NexusContext (theme, accent, toasts, confirm, modals)
│   │   ├── components/          # LayoutShell, CommandPalette (Ctrl+K), QuickCaptureModal
│   │   ├── views/               # All 14 workspace views
│   │   └── lib/api.ts           # Typed REST & multipart upload helpers
│   └── dist/                    # Production bundle served by FastAPI
├── data/                        # Persistent local storage (never commit personal data!)
│   ├── nexus.db
│   ├── vault/
│   └── backups/
├── start-nexus.ps1
└── start-nexus.bat
```

---

## 3. Installation & Startup

### Prerequisites
- **Python 3.11+** (verified with Python 3.13)
- **Node.js 20+** & **npm** (verified with Node v24)

### First-Time Setup (Already Installed in This Workspace)
```powershell
# Backend
python -m venv backend\.venv
backend\.venv\Scripts\pip install -r backend\requirements.txt

# Frontend
cd frontend
npm install
npm run build
```

### Option A — Single-Server Production Mode (Recommended for Daily Use)
Run `start-nexus.bat` (or `.\start-nexus.ps1` in PowerShell).  
This launches FastAPI on **http://127.0.0.1:8000**, serving both the REST API (`/api/*`) and the compiled React UI (`/`).

### Option B — Share with a Friend (Multi-User Isolated Workspaces)
NEXUS supports **separate password-protected user accounts** so your friend gets their own completely isolated resumes, projects, certificates, notes, and File Vault:

1. **Same Wi-Fi / LAN / Tailscale:** Run `start-nexus-share.bat` (binds `0.0.0.0:8000` and prints your LAN URL, e.g. `http://192.168.x.x:8000`). Send that link to your friend and have them click **Create Account**.
2. **Give Them Their Own Copy (Clean Repo):** Zip or push the project to GitHub — `.gitignore` automatically excludes your personal `data/` folder (`nexus.db`, `vault/`, `backups/`). When your friend runs it on their laptop, they get a fresh workspace.
3. **Cloud / Docker Hosting:** Run `docker compose up -d --build` (persists everything in `./data`) or deploy `Dockerfile` to Railway / Render / a VPS with a persistent volume at `/app/data`. Set `NEXUS_ALLOW_REGISTRATION=false` once all friend accounts are created if you want to lock signups.

### Option C — Development Mode (Hot Reload)
Terminal 1 (Backend):
```powershell
cd backend
.\.venv\Scripts\uvicorn app.main:app --reload --port 8000
```
Terminal 2 (Frontend):
```powershell
cd frontend
npm run dev
```
Open **http://localhost:5173** (Vite proxies `/api` requests to `127.0.0.1:8000`).

---

## 4. Database Initialization, Backup & Restore

- **Automatic Initialization:** On first startup, `backend/app/main.py` creates all SQLite tables in `data/nexus.db` and runs `seed_initial_data()` once (populating your 6 draft projects `TRUVA-IR`, `SentinelEDR`, `Wazuh SOC Lab`, `FlorAI`, `QuantRisk`, `AlphaTest`, starter skills, 10 learning paths, starter snippets, and starter notes without fabricating credentials or completion claims).
- **Create Full Backup:** Go to **Profile & Settings -> Backup Center -> Create Full Backup (DB + Vault)**. Snapshots are saved in `data/backups/` and can be downloaded anytime.
- **Export JSON:** Click **Export All Metadata to JSON** to download `nexus_export.json`.
- **Restore Backup:** Click **Restore from Backup (.zip)** and select any `nexus_backup_*.zip` archive to restore both `nexus.db` and `data/vault/`.

---

## 5. Keyboard Shortcuts

- `Ctrl + K` — Open Global Search & Command Center (searches all 11 modules)
- `Ctrl + Shift + N` — Open Universal Quick Capture (URL, Note, Command, File, Project Idea, Goal)
- `?` — Open Keyboard Shortcuts reference
- `Esc` — Close active modal or palette
