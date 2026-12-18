# Qiyamat brand reader

A single Expo app with one shared Qiyamat-style reading experience and three selectable brands:

- `qiyamat-kab-aayegi`
- `addawlatul-makkiyyah`
- `ikhteyarate-mustafa`

Each brand supplies its own identity, icons, colors, copy, storage namespace, and complete book content. The reader, topics list, search, saved topics, progress, bottom controls, and continuous topic-based reading flow are shared.

## Get started

Install dependencies:

```bash
npm install
```

Start the default brand:

```bash
npm start
```

Start a specific brand:

```bash
npm run project:start -- addawlatul-makkiyyah
# or
APP_PROJECT_ID=ikhteyarate-mustafa npm start
```

Inspect the resolved Expo config:

```bash
npm run project:config -- ikhteyarate-mustafa
```

Build with EAS (requires a brand `easProjectId`):

```bash
npm run project:build -- addawlatul-makkiyyah --platform android --profile production
```

See [BRANDS.md](./BRANDS.md) for the full brand workflow.

## Verification

```bash
npm run typecheck
npm run lint
```

Static web exports for every brand:

```bash
for id in qiyamat-kab-aayegi addawlatul-makkiyyah ikhteyarate-mustafa; do
  APP_PROJECT_ID="$id" npx expo export --platform web --output-dir "dist/$id"
done
```

## Content

Brand content lives in `brands/<id>/content/book.ts` using the shared `meta` + `topics` shape. Qiyamat content was carried over from the original app. The two SQLite source books were exported verbatim into the same shape by:

```bash
python scripts/export-brand-content.py
```

PDF and printed-page metadata are intentionally excluded from the app data and UI. Arabic text and `ﷺ` are preserved exactly.

## Project scripts

`scripts/project.js` sets both `APP_PROJECT_ID` and `EXPO_PUBLIC_PROJECT_ID` before launching Expo or EAS. The public variable lets statically rendered web routes select the right brand at build time.
