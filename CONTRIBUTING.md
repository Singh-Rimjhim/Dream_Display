# Contributing to Dream Desktop

Thank you for contributing to **Dream Desktop**!

## Stack & Architecture Principles

- **Vanilla HTML5, CSS3, and ES6+ Modules** — no build step required.
- **No external runtime dependencies** — Lucide-compatible inline SVG icons live in `src/ui/icons.js`.
- **Honest capabilities** — Clearly label simulated features (Terminal, System Monitor) and never fabricate live weather or real OS filesystem access.
- **Centralized persistence** — Use `src/core/storage.js` for `localStorage` and `src/core/indexedDb.js` for larger blobs (uploaded wallpapers, imported gallery images).
- **Accessible by default** — Use semantic HTML, visible `:focus-visible` outlines, ARIA labels, keyboard navigation, and `prefers-reduced-motion` support.

## Commit Conventions

Use [Conventional Commits](https://www.conventionalcommits.org/):

- `feat(scope): add new capability`
- `fix(scope): resolve bug or regression`
- `style(scope): visual or CSS updates`
- `test(scope): add or update tests`
- `docs(scope): update documentation`
- `chore(scope): tooling, config, or release tasks`

Keep commits small, logical, and verified with `npm run check` and `npm test`.

## Local Development

```powershell
npm start
# Open http://127.0.0.1:5173
```

Run checks:

```powershell
npm run check
npm test
```
