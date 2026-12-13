# Vajrakula — Mandala World

A first-person, browser-based mandala with EGA palette rendering. Walk through four cardinal gates, circle a central lotus and enter a physical chamber for each date. Twelve month galleries cover all 365 civil dates of 2026. English, Portuguese, French, Spanish, Hindi and Mandarin.

**Status: playable 3D preview, daily almanac incomplete.** The requested source is Drukpa Lunar Calendar (Drukpa Publications). A complete verified daily dataset is not available in this repository. Elemental combinations, Tibetan dates and observances are displayed as pending, never generated arbitrarily. This is not an official Drukpa product. See [the data integration notes](docs/DRUKPA-DATA.md).

## Run

Requires Node 22.12+ or a compatible newer version.

```sh
npm ci
npm run dev
# http://127.0.0.1:4174
npm test
npx playwright install chromium
npm run test:e2e
npm run build
npm run preview
```

## Explore

- WASD or arrows: walk / strafe. Shift: move faster. Q/R: turn.
- Drag the scene to look; click to capture the mouse. Escape releases it.
- E: open the day's reading after entering a chamber.
- M or Map: year atlas, month selector and direct travel to any date.
- Walk through the cyan month gates to reach the adjacent month.
- Mobile: movement pad plus drag to look; touch reading button.
- Language and visited dates persist locally. `?lang=es&date=2026-12-13` shares a selection.

Solid wall and pedestal collision, neutral placeholders for missing data, a minimap, native keyboard-accessible dialogs, reduced-motion support, and a non-WebGL atlas fallback are included. No account, external runtime assets, analytics or audio are required.

## Structure

- `src/world.js`: Three.js world, collision, controls and 16-color postprocess.
- `src/model.js`: civil-date navigation, room coordinates and source-data validation.
- `src/main.js`: accessible interface, language, map and daily reading.
- `src/i18n.js`: six-language interface.
- `public/data/drukpa-2026.json`: source-backed readings only; currently empty.
- `tests/`: date, geometry, data-validation and browser interaction tests.

The original five-festival edition remains in Git history (commit `b07abb6`). Its files are not used to populate this version. No computed Phugpa or other calendar has been labeled as Drukpa data. Six-language religious terminology still needs native-speaker review when the source readings become available.

## Deployment

`npm run build` outputs a static `dist/` directory. Relative asset paths support GitHub Pages subdirectories. The Pages workflow runs tests, builds and publishes `dist` when changes reach `main`. The 3D revision is maintained on a review branch until its daily data is ready.
