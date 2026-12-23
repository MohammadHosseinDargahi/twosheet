# 💑 TwoSheet — A digital journal for two

**English** | [فارسی](README.fa.md)

A Persian-first web app for couples: dates & memories, a polaroid gallery, a
spin-the-wheel picker, a Jalali calendar & timeline, a memory map, daily
two-person moods and a goals treasure box. The UI is **bilingual** — one click in
Settings switches the whole interface between Persian (RTL) and English (LTR).

📸 Screenshots in [`docs/screenshots/`](docs/screenshots/) · 🎤 Bilingual deck: [`docs/PRESENTATION.md`](docs/PRESENTATION.md)

## 📸 Screenshots

| Dashboard |
|:---:|
| ![English dashboard](docs/screenshots/dashboard-en.png) |

| Polaroid Gallery 📸 | Memory Map 🗺️ |
|:---:|:---:|
| ![Polaroid gallery](docs/screenshots/gallery-en.png) | ![Memory map](docs/screenshots/map-en.png) |

| Spin the Wheel 🎡 |
|:---:|
| ![Spin the wheel](docs/screenshots/wheel-en.png) |

## 🚀 Quick start

- **Just want to use it:** open the [app link](https://mohammadhosseindargahi.github.io/twosheet/) — that’s it! (First visit shows sample memories; clear them in Settings.)
- **Permanent storage + sync between two phones:** illustrated step-by-step guide in [`docs/SETUP.md`](docs/SETUP.md) — the same wizard lives inside the app (⚙️ Settings → “Set up in 5 steps”, with a one-tap code copy button).

**Priority:** design & feeling 🎨 → features 🎯 → performance ⚡
**Cost:** $0 — by default everything is stored in your browser (localStorage); optionally syncs to Google Sheets.

---

## 🚀 Run locally (nothing to install)

```powershell
# from inside the twosheet folder:
python -m http.server 8000
# then open http://localhost:8000
```

Or just open `index.html` in a browser (needs internet for Google Fonts / Tailwind CDN).

> The first run is filled with sample data so every page feels alive immediately.
> From ⚙️ Settings you can change names, the relationship start date, export/import
> JSON backups, or reset to the sample data.

---

## ☁️ Connect Google Sheets (optional, free)

1. Create a new Google Sheet (or let the script create one).
2. **Extensions → Apps Script** and replace the code with `js/apps-script/Code.gs`.
3. Run the `setup` function once to create these tabs:

   | Tab | Columns |
   |---|---|
   | `Dates` | id, title, category, status, date, location, locationUrl, note, myRating, partnerRating, image, createdAt, lat, lng |
   | `Photos` | id, caption, dateId, image, createdAt |
   | `Goals` | id, title, percent, emoji |
   | `Moods` | date, me, partner |
   | `Wallet` | id, type, amount, reason, note, actor, createdAt |
   | `Music` | id, title, artist, url, note, actor, createdAt, featured |
   | `Settings` | key, value |
   | `Spins` | dateId, title, at |

4. **Deploy → New deployment → Web app**
   - Execute as: **Me**
   - Who has access: **Anyone** (for two-person use; only share the link with your partner)
5. Paste the `.../exec` URL into TwoSheet → ⚙️ Settings → “Google Apps Script URL” and save.
   Changes then sync to Sheets automatically, and **Fetch from server** syncs other devices.
   If you already have data in this browser, tap **⬆️ Send all to server** once to upload it
   (fetching from an empty sheet would replace local data — the app always asks first).
   Uploaded photos (data URLs) are saved to a `TwoSheet Photos` folder in Google Drive.

> 💡 The in-app guide (⚙️ Settings → “Google Sheets setup guide”) walks through the same
> steps with a **Copy Apps Script code** button — no need to open files.
> If your sheet already exists, run `setup` again to add the newer columns (lat/lng).
> Tech note: Apps Script has CORS limits, so writes go via `no-cors` and reads via JSONP.

---

## 📁 Project structure

```
twosheet/
├── index.html              # UI (all views + modals) — RTL, Vazirmatn
├── css/
│   └── styles.css          # exact design tokens: colors, shadows, animations, reduced-motion
├── js/
│   ├── data.js             # categories/statuses/moods + sample (seed) data
│   ├── app.js              # app logic: routing, dashboard, filters, gallery, wheel, Jalali calendar, timeline, map, sync
│   └── apps-script/
│       └── Code.gs         # Google Apps Script backend (Sheets + Drive)
├── manifest.webmanifest    # PWA
└── sw.js                   # service worker (app-shell cache for offline)
```

## ✨ Features

- **Dashboard:** animated stat counters, today’s two-person mood + 7-day trend,
  editable goals, smart suggestions (tired → calm date; 21 days without one → new place;
  near day 100 → celebration ideas), monthly trend chart (Chart.js), recent memories
- **Dates:** instant search, filters (category/status/rating/date range), sorting,
  dual star ratings, add/edit/delete with validation, skeleton & empty states
- **Gallery:** rotated polaroids that straighten on hover, search & sort, lightbox,
  drag-&-drop upload with automatic compression
- **Wheel:** spin among past/planned/all dates, 5-second ease-out animation, confetti,
  result card, spin history
- **Calendar & Timeline:** a real Jalali calendar with per-event status dots and a
  month-grouped vertical timeline
- **Memory Map:** OpenStreetMap (Leaflet) with emoji pins and rich popups (details,
  directions, edit); coordinates are auto-found from the place name (Iran-biased
  Nominatim) or placed manually by tapping the map; stored in Sheets as `lat`/`lng`
- **Kisses Wallet 💋:** a shared balance in "kisses" — charge it with kind acts, withdraw for little wishes; monthly stats and a full transaction ledger (synced in the `Wallet` tab) — hideable from Settings
- **Our Song 🎵:** a shared playlist (YouTube/Spotify links or uploaded audio files) with inline playback, auto-next/shuffle/repeat, **folders** and **manual reordering** (drag or up/down buttons), plus one pinned featured song (synced in the `Music`/`MusicFolders` tabs) — hideable from Settings
- **Settings:** UI language (Persian ⇄ English, full RTL/LTR flip; your content stays
  untouched), appearance theme (Warm paper ⇄ Vivid — the previous colorful look),
  names, relationship start date, Apps Script connection with a step-by-step
  guide, JSON export/import, reset

## 🎨 Design system

Exact spec tokens: rose `#FF6B9D` primary, sky `#0EA5E9` secondary, warm backgrounds
`#FFF8F0`; Vazirmatn (Persian) + Inter; 4px spacing unit; 150–500ms `ease-out`
animations; complete hover/focus/active/disabled states; responsive (mobile bottom
nav → desktop); WCAG-conscious contrast and focus rings.

## 🗺️ Roadmap

Voice notes, trip mode, “on this day last year” memory replay, and full realtime sync
(today: push changes + one-tap fetch).
