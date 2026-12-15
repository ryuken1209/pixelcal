# SyncBoard

**Zero-config, real-time collaborative Kanban board.**

SyncBoard is a multiplayer Kanban workspace built with Next.js (App Router), TypeScript, and Tailwind CSS. It runs immediately out of the box with zero `.env` variables or external cloud services—persisting boards, columns, and Task cards atomically in `data/syncboard.json` while broadcasting board mutations and live collaborator presence across open tabs via Server-Sent Events (SSE).

---

## Key Features

- **Live Multi-Tab SSE Sync (No WebSocket Server):** Streams updates over standard HTTP `text/event-stream` (`GET /api/boards/[boardId]/stream`) with immediate initial snapshot hydration, 15-second heartbeats, and clean disconnect handling on `request.signal` abort.
- **Real-Time Presence Avatars & Active Card Indicators:** Tracks each tab's identity (`sessionId`, `displayName`, `avatarColor`) in `sessionStorage` so two tabs in the same browser act as distinct collaborators, displaying live avatar rings in the top bar, editable name badges, active card rings when hovering, and a co-viewer banner inside the card modal.
- **4-Column Drag-and-Drop with Optimistic UI:** Smooth native HTML5 drag-and-drop across and within `Backlog`, `In Progress`, `Review`, and `Done` columns with insertion indicators, optimistic state updates, server-side position re-indexing, and accessible move-left/right buttons.
- **Collapsible Live Activity Toast Feed:** Bottom-right real-time feed showing live collaboration events (e.g., *Sam moved "Design API schema" to Done*) with floating toast previews when collapsed.
- **Shareable Board Links & Lobby:** Switch between boards on `/`, create new shareable boards with short slug URLs (e.g., `/board/alpha-team`), or copy any board link in one click.
- **Zero-Config Local Persistence:** Auto-creates and seeds `data/syncboard.json` on first boot with `"Product Launch Q1"` and 6 realistic sample cards, using serialized atomic temp-file writes (`writeFile` + `rename`).

---

## Tech Stack & Versions

| Layer | Package | Version |
| --- | --- | --- |
| Framework | `next` (App Router) | `^16.5.1` |
| UI Library | `react` / `react-dom` | `^19.3.1` |
| Language | `typescript` | `^6.0.3` |
| Styling | `tailwindcss` / `@tailwindcss/postcss` | `^4.3.5` |
| Icons | `lucide-react` | `^1.92.0` |

---

## Quick Start (3 Steps)

No `.env` file or external cloud database setup is required.

1. **Clone the repository**
   ```bash
   git clone https://github.com/ryuken1209/syncboard.git
   cd syncboard
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the development server**
   ```bash
   npm run dev
   ```

Open [http://localhost:3000](http://localhost:3000) in your browser. On the first request, SyncBoard automatically creates and seeds `data/syncboard.json`.

---

## Testing Real-Time Multiplayer Sync

1. On the Lobby at [http://localhost:3000](http://localhost:3000), click **Launch "Product Launch Q1"** to open the seeded demo board (`/board/product-launch-q1`).
2. Click **Copy Board Link** in the top presence bar and open the copied URL in a second browser tab placed side by side.
3. Because SyncBoard stores each tab's identity in `sessionStorage`, both tabs automatically join with distinct names and avatar colors (click your display name badge in either tab to customize it).
4. Drag and drop cards between columns, edit a card in the detail modal, or hover over cards in Tab 1—Tab 2 updates immediately with the new card positions, active viewer rings, presence avatars, and **Live Activity** feed entries.

---

## Project Structure

```text
src/
├── types/
│   └── board.ts                           # Shared TypeScript interfaces for boards, cards, presence & SSE events
├── lib/
│   ├── db/
│   │   └── board-store.ts                 # Atomic JSON persistence, pub/sub listener map & presence registry
│   ├── api-helpers.ts                     # JSON body parsing, actor extraction & API error handling
│   ├── client-identity.ts                 # Tab-scoped sessionStorage collaborator identity store
│   ├── identity.ts                        # Preset collaborator names, avatar colors & initials helpers
│   └── time.ts                            # Relative timestamp formatting
├── components/
│   ├── lobby/
│   │   └── lobby-client.tsx               # Board switcher, quick-launch CTA & Create Board modal
│   └── board/
│       ├── kanban-board-client.tsx        # SSE subscription, optimistic drag-and-drop & board canvas
│       ├── presence-bar.tsx               # Copy link button, Live status dot, avatars & editable name badge
│       ├── kanban-card.tsx                # Draggable card, priority pill, move buttons & active viewer ring
│       ├── card-modal.tsx                 # Card detail modal with live co-viewer indicator
│       └── activity-feed.tsx              # Collapsible bottom-right live activity toast feed
└── app/
    ├── page.tsx                           # Board lobby (/)
    ├── board/[boardId]/
    │   ├── page.tsx                       # Live Kanban board (/board/[boardId])
    │   └── not-found.tsx                  # Missing board fallback
    └── api/boards/
        ├── route.ts                       # GET list boards, POST create board
        └── [boardId]/
            ├── route.ts                   # GET board snapshot
            ├── stream/route.ts            # GET SSE real-time stream + 15s heartbeat + abort cleanup
            ├── presence/route.ts          # POST active card & collaborator identity updates
            └── cards/
                ├── route.ts               # POST create card
                └── [cardId]/route.ts      # PATCH update/move card, DELETE card
```

---

## License

Licensed under the [MIT License](LICENSE).
