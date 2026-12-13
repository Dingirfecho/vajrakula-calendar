# Vajrakula Calendar

A browser-based Tibetan Buddhist calendar imagined as an EGA game mandala. English, Portuguese, French, Spanish, Hindi and Mandarin (simplified Chinese). No runtime dependencies or external assets.

## Run

```sh
npm run dev
# http://localhost:4173
npm test
```

Select the five numbered mandala gates or the event cards; switch to the Gregorian monthly grid; export an all-day `.ics` event. Language preference persists locally, and language/event selections are shareable through URL parameters (`?lang=es&event=saga`). All controls are keyboard accessible, layouts adapt to mobile, and dates use local noon for display to avoid timezone drift.

## Scope and sources

This first edition is a curated **2026** calendar, not a comprehensive lunar calendar or an astronomical conversion engine. January and early February precede the Fire Horse year 2153, which begins at Losar. Dates vary between traditions; confirm with your community. No recurring practice dates or unsupported years are inferred. The mandala is an original navigation illustration, not a ritual diagram.

| Celebration | Gregorian date | Tibetan month/day |
|---|---|---|
| Losar | 2026-02-18 | 1/1 |
| Chötrul Düchen | 2026-03-03 | 1/15 |
| Saga Dawa Düchen | 2026-05-31 | 4/15 |
| Chökhor Düchen | 2026-07-18 | 6/4 |
| Lhabab Düchen | 2026-11-01 | 9/22 |

Sources consulted December 13, 2026:
- [Root Institute: Losar and days of miracles](https://www.rootinstitute.ngo/spiritual-programme/12543/ch%C3%B6tr%C3%BCl-d%C3%BCchen-losar-and-lord-buddha-s-14-days-of-miracles)
- [FPMT: Saga Dawa 2026](https://fpmt.org/edu-news/saka-dawa-duchen-2026-sunday-may-31/)
- [Nyingma Trust: four great celebrations](https://nyingmatrust.org/NyingmaTrustWalks/prayer.html)
- [Tibetan calendar reference](https://luminouswisdom.ca/en/zangli/)

Translations are editorial and should receive native-speaker review, especially for religious terminology. Event content and localization live in `data.js`.

## Publish

The GitHub Actions workflow tests and deploys static files to GitHub Pages on pushes to `main`. Configure **Settings → Pages → Source → GitHub Actions**. The anticipated URL is https://dingirfecho.github.io/vajrakula-calendar/ . Alternatively serve the five root application files using any static host.
