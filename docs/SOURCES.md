# Daily calendar sources

## Dates and observances: Zangli

User-selected reference: https://zangli.org/en/2027/ . The 2026 and 2027 daily JSON exports are available through https://zangli.org/data/index.json under **CC BY 4.0** (https://creativecommons.org/licenses/by/4.0/). Attribution: **zangli.org (百年藏曆)**. Data version: `20261217-1`. Retrieved December 18, 2026.

Vajrakula adapts the JSON into its daily-record schema and translates the interface/observance names into English, Portuguese, French, Spanish, Hindi and simplified Chinese. Attribution and source links are provided in the application and each daily reading. This is an independent adaptation, not an endorsed product.

Zangli's crosswalk is based on *Tibetan, Gregorian and Chinese Lunar Calendar Comparison (1951–2050)*. Its rules preserve intercalary months, repeated and omitted lunar days, and observances moved earlier for an omitted date. We import those results rather than reconstructing them from a mean lunar month. Annual observances do not occur in an intercalary month, and repeated dates retain observances on the first occurrence, following Zangli.

Eclipses are indexed by **Beijing date**. Their maximum is supplied in UTC; their presence does not mean they are visible from the visitor's location. The user's device-local date determines the Today button only; it does not recalculate the source calendar.

## Daily elemental pairs

Vajrakula computes each civil day independently in scripts/phugpa.py using
[Svante Janson, Tibetan Calendar Mathematics](https://arxiv.org/abs/1401.6285),
sections 7 and 10. Exact rational arithmetic from epoch E1987 gives the end
of the first lunar day spanning dawn. Subtract elapsed days in mansion units
before taking the integer sector modulo 27, including on repeated days.
This is distinct from the 28 reference stars at midnight.

The weekday and mansion elements are traditional correspondences. See
[Study Buddhism, Tibetan-English Glossary](https://studybuddhism.com/en/advanced-studies/history-culture/tibetan-astrology/tibetan-english-glossary-of-astrology-terms)
and Michael Erlewine, Tibetan Astrology, p. 497. For variant entries we use
fire for sa ga (glossary) and water for khrums smad (Erlewine).
No external almanac export supplies these values.

For March 9 through May 6, 2027, Zangli marks the second occurrence of
month two as leap. We keep this label and flag the difference from the
first-occurrence convention. The generator checks all 730 lunar day numbers.

## Refresh and validate

```sh
python3 scripts/import-calendars.py --fetch
node scripts/watch.mjs
npm test
npm run test:e2e
npm run build
```

The importer refuses wrong years, duplicate civil dates, missing dates, and lunar day mismatches. Source hashes are recorded in each yearly JSON. Native-speaker review of religious terminology remains advisable; translations are editorial.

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
