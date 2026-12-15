# Contributing to SyncBoard

Thank you for your interest in contributing to SyncBoard!

## Local Development

```bash
npm install
npm run dev
```

No `.env` variables or external database setup are required—`data/syncboard.json` is automatically created and seeded on the first request.

## Verification Checklist

Before opening a pull request, please ensure TypeScript typechecking, ESLint, and the production Next.js build all pass cleanly with zero errors:

```bash
npm run typecheck
npm run lint
npm run build
```

## Guidelines

- Keep React components modular, strongly typed with TypeScript, and scoped cleanly.
- Never commit `data/`, `.env*` secrets, `node_modules/`, or `.next/`.
- Maintain atomic file writes (`writeFile` + `rename`) and clean position re-indexing for all board/card store mutations.
