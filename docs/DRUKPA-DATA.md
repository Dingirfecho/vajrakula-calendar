# Drukpa daily data: integration boundary

The requested reference is **Drukpa Lunar Calendar**, published by Drukpa Publications (App Store ID 973390275; Android package `com.drukpa.android.calendar`), not Bhutan's Druk Zakar.

The store describes daily observances and date conversion, but is not a machine-readable daily almanac. No public, complete, verified 2026 daily export was found during implementation. We have not accessed an installed copy of the app. The current `public/data/drukpa-2026.json` therefore contains **zero daily readings**. All 365 Gregorian dates are navigable; that does not imply 365 verified Tibetan readings. There is no claim of affiliation with Drukpa Publications.

Do not infer daily elements from the civil weekday alone, use an average lunar month, or silently replace the reference with Phugpa/Tsurphu data. Repeated/omitted lunar dates and different calendrical traditions require explicit handling by the source. Four architectural color groups in the scene are wayfinding, not day elements. Each day chamber remains neutral until data are verified.

## Accepted record

```json
{
  "schemaVersion": 1,
  "year": 2026,
  "days": [
    {
      "date": "YYYY-MM-DD",
      "lunar": { "month": 1, "day": 1, "intercalaryMonth": false, "repeatedDay": false },
      "elements": ["earth", "water"],
      "observances": { "en": [], "es": [], "pt": [], "fr": [], "hi": [], "zh": [] },
      "source": { "title": "Drukpa Lunar Calendar — edition and page/date", "url": "https://..." }
    }
  ]
}
```

This is a schema illustration, not a real date/element assignment. Elements use `earth`, `water`, `fire`, `wind`. The validator rejects invalid dates, duplicates, missing provenance, invalid element pairs and invalid lunar dates. A missing observation is not represented as an auspicious day. Once a dataset is supplied, verify beginning/end of Tibetan months, repeated/omitted dates, Losar and several element pairs against the source before enabling it. Include the source's timezone/day-boundary convention and any intra-day element changes rather than discarding them.

## References inspected

- https://apps.apple.com/app/drukpa-lunar-calendar/id973390275
- https://play.google.com/store/apps/details?id=com.drukpa.android.calendar
- https://www.drukpa.eu/en/activities/practices-and-major-dates-at-the-drukpa-plouray-buddhist-center

The last source verifies the existence of recurring practice dates, but does not provide the full Drukpa daily elemental data. It has not been substituted for them.
