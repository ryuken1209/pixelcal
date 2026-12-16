# PixelCal

**3D-animated 12-month color-coded calendar and daily note journal spanning the years 2000 to 3000.**

PixelCal is a tactile obsidian-studio calendar built with Next.js (App Router), TypeScript, Tailwind CSS, and Framer Motion. Every day tile renders as a crisp physical keycap (`bg-white` by default) that flips in 3D space when marked **Red**, **Blue**, **Green**, or **Violet**, morphs smoothly into an elevated glass note editor, and persists sparsely to a local JSON file (`data/pixelcal.json`) with zero `.env` variables or external cloud services.

---

## Key Features

- **Millennium Calendar Range (2000–3000):** Navigate any year from `2000` through `3000` with accurate Gregorian leap-year rules (`2000`, `2024`, `2400` vs `2100`, `3000`), Previous/Next controls, a direct year jumper, and a **Today** shortcut.
- **3D Perspective Month Cards:** All 12 months render inside `perspective: 1200px` glassmorphism cards with cursor-reactive 3D tilt, specular lighting, and tactile keycap depth bevels.
- **Click-to-Morph 3D Day Editor:** Clicking any day tile morphs it (`layoutId="day-tile-YYYY-MM-DD"`) into an elevated 3D glass editor with 4 glowing color swatches + **White (Reset)**, triggering an immediate 3D `rotateY` flip and spring pulse.
- **Daily Note Journal:** Write, edit, or clear daily notes with `Ctrl/Cmd + Enter` shortcut, instant save feedback, and corner note indicator dots on marked days.
- **View Morphing & Live Counters:** Switch between the **12-Month Grid** and **Focused Month View** (larger 3D tiles showing note previews inside each square) alongside live animated counters for **Red, Blue, Green, Violet, and White** days.
- **Zero-Bloat Sparse Local Persistence:** Auto-creates and seeds `data/pixelcal.json` on first request with 8 realistic entries in the current month/year, using atomic temp-file writes (`writeFile` + `rename`) and deleting keys when reset to default white with an empty note.

---

## Tech Stack & Package Versions

### Dependencies

| Package | Version | Role |
| --- | --- | --- |
| `next` | `^16.5.1` | App Router framework & API route handlers |
| `react` | `^19.3.1` | UI rendering library |
| `react-dom` | `^19.3.1` | React DOM bindings |
| `framer-motion` | `^15.0.3` | 3D transforms, `layoutId` morphing, and spring animations |
| `lucide-react` | `^1.92.0` | Studio icons |

### Dev Dependencies

| Package | Version | Role |
| --- | --- | --- |
| `typescript` | `^6.0.3` | Static type checking |
| `tailwindcss` | `^4.3.5` | Utility-first styling |
| `@tailwindcss/postcss` | `^4.3.5` | PostCSS Tailwind v4 integration |
| `eslint` | `^9.39.5` | Linting |
| `eslint-config-next` | `^16.5.1` | Next.js & TypeScript ESLint rules |
| `@types/node` | `^26.6.12` | Node.js type definitions |
| `@types/react` | `^19.3.4` | React type definitions |
| `@types/react-dom` | `^19.3.0` | React DOM type definitions |

---

## Quick Start (3 Steps)

No `.env` file or external database is required.

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd pixelcal
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the development server**
   ```bash
   npm run dev
   ```

Open [http://localhost:3000](http://localhost:3000) in your browser. On the first request, PixelCal automatically creates `data/pixelcal.json` seeded with 8 sample entries in the current month and year.

---

## API Endpoints

- `GET /api/entries?year=2026` — Validates `year` (`2000`–`3000`) and returns all saved entries for that year.
- `PUT /api/entries/[date]` — Validates `YYYY-MM-DD` (`2000-01-01` to `3000-12-31`), saves `{ color, note }`, removes the key if reset to `color: null` and empty note, and returns the updated entry.

---

## Verification Scripts

```bash
npm run typecheck
npm run lint
npm run build
```
