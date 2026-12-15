# Changelog

All notable changes to **SyncBoard** are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-12-15

### Added
- **Board Lobby & Creation**: Landing page (`/`) with board switcher, column breakdown progress bars, quick-launch button for the seeded `"Product Launch Q1"` demo board, and a **Create New Board** modal generating short shareable slug URLs (`/board/[boardId]`).
- **4-Column Drag-and-Drop Kanban**: Native HTML5 drag-and-drop across and within `Backlog`, `In Progress`, `Review`, and `Done` columns with drop-zone insertion highlights, optimistic UI state updates, server-side position re-indexing, inline card creation, accessible left/right move buttons, and a card detail modal.
- **SSE Live Sync Stream**: Real-time `text/event-stream` endpoint (`GET /api/boards/[boardId]/stream`) pushing immediate initial snapshots, broadcasting `board_updated` and `presence_updated` events from an in-memory server-side pub/sub listener map, emitting 15-second heartbeat comments, and cleaning up disconnected sessions on `request.signal` abort.
- **Active User Presence**: Tab-scoped `sessionStorage` collaborator identities (`sessionId`, `displayName`, `avatarColor`), top-bar online avatar stack with color rings, editable display name badge, one-click **Copy Board Link**, hover/modal active card rings, and live co-viewer indicators inside the card detail modal.
- **Live Activity Feed**: Collapsible bottom-right activity feed displaying real-time card creations, moves, edits, and deletions with floating toast previews when collapsed.
- **Zero-Config Local Persistence**: Atomic JSON datastore (`src/lib/db/board-store.ts` → `data/syncboard.json`) using serialized promise queuing and temp-file `writeFile` + `rename` with automatic demo board seeding on first boot.
