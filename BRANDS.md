# Brands

The app uses one shared codebase and one shared reader UI. A brand is selected at build/start time with `APP_PROJECT_ID` and supplies the identity and book content.

## Current brands

| ID | App name | Android package | EAS project ID | Editions |
| --- | --- | --- | --- | --- |
| `qiyamat-kab-aayegi` | Qiyamat Kab Aayegi | _unset (set before EAS build)_ | _unset_ | Roman Urdu, Hindi |
| `addawlatul-makkiyyah` | Addawlatul Makkiyyah | `com.makkiyyah` | `c1f336e3-9b47-466a-9bd0-f57c6fd74a8b` | Roman Urdu, English |
| `ikhteyarate-mustafa` | The Power of Al-Mustafa | `com.mustafa` | `f9b25a72-433c-4116-ba92-c1b451703d19` | Roman Urdu, Hindi, English |

## Layout

```text
brands/
  index.js                       # discovers brand.config.js files
  <brand-id>/
    brand.json                   # identity, assets, colors, copy, storage namespace
    brand.config.js              # CommonJS shim used by build tooling
    assets/
      images/                    # icon, splash, adaptive icons, favicon, tab icons
      expo.icon/                 # iOS icon
      db/                        # source SQLite DB (kept for traceability)
    content/
      book.ts                    # complete default book in the shared topic model
```

`app.config.js` reads the selected brand and embeds it in `expo.extra.brand`, along with `extra.projectId` and `extra.projectIds`. It also sets `EXPO_PUBLIC_PROJECT_ID`, which statically rendered web routes use to pick the brand before `expo-constants` is available.

`src/lib/brand.ts` exposes `projectId`, `projectIds`, and `brand` to the app. `src/data/book.ts` registers the available editions for each brand. `src/lib/edition.tsx` lets readers switch editions and remembers the selection. `src/constants/theme.ts` builds the app palette from the brand, and `src/lib/storage.ts` keeps progress, completion, and bookmarks separate for each brand and edition.

## Multiple language editions

Each edition has its own `BookMeta.language`, title, topics, and stable edition ID. Add another translated book import to `src/data/book.ts` under the relevant brand's `editionCatalog`; the shared language picker will then appear with that edition automatically. Reading state is stored per edition so switching languages never mixes progress or bookmarks.

## Commands

```bash
npm start                                      # default brand
npm run project:start -- addawlatul-makkiyyah  # explicit brand
npm run project:config -- ikhteyarate-mustafa   # resolved config
npm run project:build -- addawlatul-makkiyyah --platform android --profile production
```

For direct Expo commands, set both variables:

```bash
APP_PROJECT_ID=ikhteyarate-mustafa EXPO_PUBLIC_PROJECT_ID=ikhteyarate-mustafa npx expo start
```

The `project:*` scripts set these for you.

## CI checks

- `.github/workflows/validate-mobile-projects.yml` runs on pull requests and pushes to `main`. It discovers every brand from `brands/`, checks that each brand is wired into `src/lib/brand.ts` and `src/data/book.ts`, and resolves each Expo config with the correct `APP_PROJECT_ID`.
- `.github/workflows/android-ci.yml` accepts a `project_id` input (`all` builds every brand in parallel). Pull-request and push builds use `addawlatul-makkiyyah` because it has a configured Android package. Set `app.packageId` in `brands/qiyamat-kab-aayegi/brand.json` before building that brand in CI.
- Production Android builds upload an AAB artifact. Google Play upload only runs when `deploy_to_play` is selected, and uses the selected brand's `app.packageId`.

## Storage namespaces

- `qiyamat-kab-aayegi`: `qiyamat`
- `addawlatul-makkiyyah`: `addawlatul-makkiyyah`
- `ikhteyarate-mustafa`: `ikhteyarate-mustafa`

Keys are `<namespace>:<edition-id>:progress-v2`, `<namespace>:<edition-id>:completed-v2`, and `<namespace>:<edition-id>:bookmarks-v2`. This keeps saved reading state separate between brands and language editions.

## Adding a brand

1. Create `brands/<id>/brand.json` and `brand.config.js`.
2. Add the brand images under `brands/<id>/assets/images/` and `brands/<id>/assets/expo.icon/`.
3. Add `brands/<id>/content/book.ts` in the shared `meta`/`topics` shape.
4. Add the content import to `src/data/book.ts` and the brand JSON import to `src/lib/brand.ts`.
5. Run `npm run project:config -- <id>`, `npm run typecheck`, and `npm run lint`.

Set `app.packageId`, `app.versionCode`, and `app.easProjectId` before building a store app.
