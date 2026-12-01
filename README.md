# FermentLab

**Build it. Measure it. Make it better.**

FermentLab is a mobile-first workspace for designing, calculating, saving, and tracking home-fermentation recipes. The current MVP focuses on mead, melomel, cider, cyser, and fruit wine.

## Current MVP

- Build recipes by fermentation stage: Primary, Secondary, and Finish
- Calculate estimated OG, FG, ABV, fermentable sugar, and fermentation time
- Scale recipes and switch between US and metric units
- Choose from detailed yeast profiles with tolerance, temperature, use, and nutrient guidance
- Add, remove, and save custom ingredients
- Measure in lb, oz, gal, qt, pt, cup, tbsp, and tsp (US) or kg, g, L, and mL (metric); the unit lists follow the US / Metric toggle
- Keep your own ingredient and yeast library in the Library tab, with a PPG and sugar sanity check on every entry
- Pick a saved recipe from the recipe name field to load it
- Save recipes and batch logs in the browser with `localStorage`
- Give the AI Brewer read-only recipe and batch context while keeping brewing math deterministic
- Use a responsive interface designed for phones first

## Project structure

- `app/` — FermentLab interface, domain data, calculations, and styles
- `public/` — static assets, including the FermentLab favicon
- `PRODUCT_SPEC.md` — product goals and MVP behavior
- `ARCHITECTURE.md` — technical architecture and implementation notes
- `DATA_MODEL.md` — recipe, batch, ingredient, and yeast data model
- `tests/` — automated test area
- `scripts/` — local build and packaging helpers

## Run locally

FermentLab requires Node.js 22.13 or newer.

```bash
npm ci
npm run dev
```

Then open the local address shown in the terminal.

## Verify a production build

```bash
npm run build
```

## Current storage model

Recipes, batch logs, and custom ingredient presets are stored in the current browser. Clearing browser storage removes that local data. Cloud accounts and cross-device synchronization are outside the current MVP.

## Product direction

Likely next steps include richer batch tracking, exportable recipe cards, shared ingredient data, account-backed storage, and expanded fermentation styles.

## Technology

FermentLab uses React, TypeScript, Next.js-compatible Vinext, Tailwind CSS, and Cloudflare Workers tooling.

## Hosting on GitHub Pages

The app is client-only, so `npm run build:pages` makes a static copy in `dist-pages/` (config in `vite.pages.config.ts`, entry in `static/`). The `Deploy to GitHub Pages` workflow publishes it on every push to `main`. In the repo, set Settings > Pages > Source to "GitHub Actions".

## Pantry and CSB imports

The Pantry tab stores ingredient/yeast stock, quantities, and lot notes in the same browser as your recipes. Recipe suggestions compare saved recipes against stock, aggregate repeated additions (including finishing ingredients), and convert compatible US/metric units. Names and varieties must match exactly apart from case/spacing. Mass and volume are kept separate; no ingredient substitutions or stock deductions happen automatically. Yeast availability is shown separately, without assuming a required dose.

The CSB recipes tab includes 268 source cards for mead, wine, and cider from the CSB Recipe Box catalog. These cards are not transcript-verified. Review every original line, map it to a catalog/custom ingredient or mark it reference-only, and confirm amount, unit, stage, final batch volume, yeast, and planning target FG. Mark duplicate US/metric lines reference-only to avoid double counting. Import saves a separately editable adaptation and preserves the original video link, source readings, all source lines, and import decisions. Reference-only ingredients do not enter gravity estimates or pantry matching. New recipes are experimental; source cards do not establish successful testing.

Pantry stock is browser-local and does not sync across devices. Storage errors are displayed, and saving waits until existing browser data has loaded.
