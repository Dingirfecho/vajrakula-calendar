# Vajrakula — Mandala World

Walk inside a first-person 3D mandala in your browser. Four monumental gates, a central lotus, and one physical chamber for every day. **2026 and 2027: 730 daily readings**, in English, Portuguese, French, Spanish, Hindi and Mandarin (simplified Chinese).

- EGA 16-color rendering, pixelated geometry, solid walls and keyboard/mouse/touch movement.
- Daily weekday–lunar-mansion elemental pairs, represented by colors and symbols inside each chamber and on the map.
- Tibetan dates, intercalary/repeated/omitted days, recurring and annual observances, traditional hair-cutting/prayer-flag indicators and eclipses.
- Year/month atlas, direct date travel, adjacent-month gateways, minimap and visited-date persistence.
- Source links in every reading; no runtime analytics or remote dependencies.

[Open the published calendar](https://dingirfecho.github.io/vajrakula-calendar/?lang=es)

## Sources

Dates/observances: **[zangli.org](https://zangli.org/en/2027/), CC BY 4.0**, adapted and translated. Daily elemental pairs: **[Tibastro, Phugpa XML calendar](https://tibastro.be/Calendar/YearCalendarXML?yearId=0)**, joined by civil date. Zangli does not supply those elemental pairs. The two sources differ in intercalary-month designation in part of 2027; affected dates show that distinction. This is an independent calendar, not an official Drukpa application. See [source details, license and validation](docs/SOURCES.md).

## Run

Node 22.12+ or compatible newer version:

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

## Controls

WASD/arrows walk; Shift moves faster; Q/R turn. Drag to look or click to capture the mouse; Escape releases it. E opens a chamber's daily reading, M opens the atlas. On touch screens use the direction pad and drag the scene to look. Cyan courtyard portals move to the adjacent month. The atlas also offers a year selector and direct date travel.

Language and visited dates persist locally. `?lang=es&date=2027-04-07` shares a date selection. Native keyboard-accessible dialogs, reduced-motion support and a date-atlas fallback for browsers without WebGL are included.

## Structure

- `src/world.js`: Three.js scene, collisions, movement, daily element markers and EGA postprocess.
- `src/model.js`: date navigation, room coordinates and provenance validation.
- `src/main.js`: map, source-backed readings, date/year state and accessible UI.
- `src/i18n.js`, `src/readings-i18n.js`: six-language labels.
- `public/data/calendar-{2026,2027}.json`: locally bundled, sourced daily data.
- `scripts/import-calendars.py`: reproducible source import and cross-check.
- `tests/`: calendar/source/geometry unit tests and browser interaction tests.

The original five-festival edition remains in Git history (`b07abb6`). The current version uses daily data throughout. The 3D mandala is an original navigable design, not a ritual mandala reconstruction.

## Deployment

`npm run build` produces static `dist/` files with relative asset paths. GitHub Actions tests and builds the app, then publishes it to Pages from `main`.

The **Sky & elements** button opens the 28 reference stars from Rigpa Wiki,
computed for 00:00 IST in Bodhgaya on the selected day, alongside the daily
Phugpa elements. The palace's floating Moon shows that instant's lunar phase;
the sky chart includes its actual altitude, even below the horizon. See
[calculation conventions and attribution](docs/SOURCES.md#midnight-sky-and-28-reference-stars).

**Play music** starts an original atmospheric retro drone. **Mute music** fades
it out; volume is adjustable under **Controls**. Sound never starts automatically.
