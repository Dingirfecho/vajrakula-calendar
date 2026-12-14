# Daily calendar sources

## Dates and observances: Zangli

User-selected reference: https://zangli.org/en/2027/ . The 2026 and 2027 daily JSON exports are available through https://zangli.org/data/index.json under **CC BY 4.0** (https://creativecommons.org/licenses/by/4.0/). Attribution: **zangli.org (百年藏曆)**. Data version: `20261201-1`. Retrieved December 14, 2026.

Vajrakula adapts the JSON into its daily-record schema and translates the interface/observance names into English, Portuguese, French, Spanish, Hindi and simplified Chinese. Attribution and source links are provided in the application and each daily reading. This is an independent adaptation, not an endorsed product.

Zangli's crosswalk is based on *Tibetan, Gregorian and Chinese Lunar Calendar Comparison (1951–2050)*. Its rules preserve intercalary months, repeated and omitted lunar days, and observances moved earlier for an omitted date. We import those results rather than reconstructing them from a mean lunar month. Annual observances do not occur in an intercalary month, and repeated dates retain observances on the first occurrence, following Zangli.

Eclipses are indexed by **Beijing date**. Their maximum is supplied in UTC; their presence does not mean they are visible from the visitor's location. The user's device-local date determines the Today button only; it does not recalculate the source calendar.

## Daily elemental pairs: Tibastro / Phugpa

Zangli does **not** publish the daily weekday–lunar-mansion elemental pair. Those factual pairs are separately sourced from **Tibastro, Karma Deleg Tondrup**, using the public Phugpa XML year calendar:

- https://tibastro.be/calendar/YearCalendarXML/2025
- https://tibastro.be/calendar/YearCalendarXML/2026
- https://tibastro.be/calendar/YearCalendarXML/2027
- Public year-selection/export UI: https://tibastro.be/Calendar/YearCalendarXML?yearId=0

The year selector generates an export via `POST /calendar/NewXML` with `year` and `tradition=1`, then opens `/calendar/YearCalendarXML/{year}`. See `scripts/import-calendars.py` for a reproducible importer. Because these are Tibetan years, the 2025 export supplies early civil 2026, and the 2026 export supplies early civil 2027.

Only factual astronomical/calendar fields are extracted: `DayDate`, `CombWeekday`, `CombLunarMansion`, lunar mansion name, and the source's lunar month/day. Omitted days (`DayType=O`, `DayDate=0`) are excluded. Both occurrences of repeated days retain their **own** civil-date elemental pair. No interpretive predictions or source prose have been copied. Zangli's license applies to the Zangli date/observance data; it is not represented as a license for Tibastro's site.

Pair order is **weekday element, then lunar-mansion element**. This is not the five-element animal-year cycle. Colors/symbols are an original navigation convention: earth/yellow/square, water/cyan/waves, fire/red/triangle, wind/green/diamond. Four gate colors are architectural wayfinding only.

## Cross-check and intercalary convention

There are **730 civil dates**, each with a Zangli date and a Tibastro elemental pair. The importer checks every row's Gregorian weekday element and compares lunar day and absolute month numbers across sources. All 730 align on those two numbers.

**59 dates in 2027 differ in intercalary-month designation** (March 9–May 6). Tibastro labels the first second month as inserted; Zangli labels the later second month as leap. We do not erase that disagreement: the displayed date/observances follow Zangli, the elements are joined by exact civil date, and each affected daily reading shows a source-convention note. Both source lunar representations remain in the JSON.

## Refresh and validate

```sh
python3 scripts/import-calendars.py --fetch
npm test
npm run test:e2e
npm run build
```

The importer refuses wrong years, duplicate civil dates, missing dates, unsupported elements, weekday mismatches and lunar day/month mismatches. Source hashes are recorded in each yearly JSON. Native-speaker review of religious terminology remains advisable; translations are editorial.

The earlier requested Drukpa app is not the data source. The user subsequently supplied Zangli as the usable reference; the site names its actual sources throughout.

## Midnight sky and 28 reference stars

The observing instant is **00:00 IST (UTC+05:30)** at the start of the selected
civil day, at 24.696° N, 84.991° E, elevation 110 m near Bodhgaya's Mahabodhi Temple.
It is always 18:30 UTC on the preceding date. Astronomy Engine computes the Moon's
illuminated fraction and phase, and topocentric horizontal positions. Azimuth is
clockwise from north; altitude is geometric (no atmospheric refraction).

Names, order and star identifications follow the user-selected
[Rigpa Wiki list](https://rigpawiki.org/index.php?title=Twenty-eight_constellations&oldid=81766).
This source is not a set of astronomical mansion boundaries. Its identifications
are preserved rather than silently replaced with a different nakshatra system.
Two entries lack a unique star: Lyra is represented by Vega; unspecified Arietis
by 41 Arietis. These choices are disclosed in the interface. No nearest-star rule
is used to invent the Moon's traditional mansion or elemental associations.

The 28 J2000 reference positions in `src/constellations.json` are an extracted and
renamed subset of David Nash's [HYG v4.1 catalogue](https://github.com/astronexus/HYG-Database),
licensed [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
This adapted data file remains under that license. Catalogue IDs are retained;
distance is converted from parsecs to light years. Astronomy Engine applies
precession, nutation and observer transformations; proper motion is not propagated,
so positions are an educational approximation, displayed to 0.1 degree.

The phase disc above the palace is a symbolic, north-up display, deliberately
visible even when the actual Moon is below the horizon. The sky chart shows its
real computed altitude and azimuth, including the lower hemisphere. Gold 3D markers
show the reference stars above the horizon, from the central courtyard viewpoint.
The existing daily Phugpa mansion and elements are almanac readings, **not** values
recomputed for the midnight observing instant.

## Music

`src/music.js` is an original, procedural Web Audio drone: slowly beating triangle
and sine tones, fifths, filtering and feedback delay. There are no third-party
recordings. Playback requires a deliberate click, starts muted, and has mute and
volume controls. New UI labels are provided in all six supported languages.
