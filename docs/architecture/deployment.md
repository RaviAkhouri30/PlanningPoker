# Deployment

Nothing in this document is created or deployed without the owner's explicit OK.

```mermaid
flowchart LR
  dev[Push / PR to main] --> gha[GitHub Actions]
  gha --> ci["npm ci · Java 21 · test:rules · build · api tests + build"]
  ci --> cfg["write-runtime-config.mjs from FIREBASE_* secrets"]
  cfg --> rules["push to main only: deploy firestore.rules + indexes (service account)"]
  rules --> swa[Azure Static Web Apps: app + managed Functions]
  rules -- before the site --> fs[(Firebase project)]
  manual["Actions: Deploy Firestore rules (by hand)"] --> fs
  fns["functions/: npm run deploy:functions, by hand"] -- before the push --> fs
  watch["watchUsage, every 5 min"] -- reads usage --> mon[Cloud Monitoring]
  watch -- pauses or reopens the rules --> fs
  swa -- browsers talk directly to --> fs
```

| Environment  | Backend                                                                         | How to run                                         |
| ------------ | ------------------------------------------------------------------------------- | -------------------------------------------------- |
| Local        | Fake (in memory)                                                                | `npm start`                                        |
| Emulator     | Firestore + Auth emulators, project `demo-planning-poker`                       | `npm run emulators`, then `npm run start:emulator` |
| Live (local) | The real Firebase project, alias `live`, config from `public/runtime-config.js` | `npm run start:live`                               |
| Production   | The real Firebase project                                                       | Azure Static Web Apps, config from GitHub secrets  |

- `public/staticwebapp.config.json` rewrites the app's own addresses (`/rooms`, `/terms`,
  `/privacy`, `/r/*`) to `/index.html`, so links to them work, and answers any other address with
  `/index.html` and a **404** status (`responseOverrides`), where the app shows "Page not found"
  (ADR-0022). **A new top-level route needs a line there too**, or it still works but answers 404.
  Room pages and My rooms also send `X-Robots-Tag: noindex`. It serves `runtime-config.js` without
  caching, and caches the hashed build files (`main-*`, `chunk-*`,
  `styles-*`, `media/*`) for a year as `immutable`: a new build has new names, so returning
  visitors never re-check them. `index.html` keeps Azure's short default, so a deploy shows up
  within a minute.
- The Firebase web config is never committed: CI writes `runtime-config.js` from the `FIREBASE_*`
  secrets; locally copy `public/runtime-config.example.js`.
- The Static Web App is `brave-pond-019ab0610` (Free plan, linked to `RaviAkhouri30/PlanningPoker`,
  branch `main`). Its deployment token is the `AZURE_STATIC_WEB_APPS_API_TOKEN_BRAVE_POND_019AB0610`
  secret. `azure-static-web-apps.yml` is the only deploy workflow: Azure's generated one was removed
  because its Oryx build can't run Angular 22 and doesn't write `runtime-config.js`.
- **Firestore rules** deploy from CI (ADR-0013): on every push to `main`, after the rules tests and
  before the site, and on demand from **Actions → Deploy Firestore rules → Run workflow** (also in
  the GitHub mobile app). `npm run deploy:rules` still works from a machine logged in to Firebase.
- **Firebase functions** deploy by hand, `npm run deploy:functions`, and **before** pushing a change to
  deletion (ADR-0014): the push deploys rules that allow deleting a room, and without the functions a
  deleted room would leave its contents behind.
- **The daily pause** (ADR-0015): `watchUsage` releases deny-all rules when the day's Firestore use
  reaches its limit and brings the saved rules back the next Pacific day. A rules deploy during a
  pause reopens the app until the next check, 5 minutes later at most.
- Before going live: deploy the rules, turn on Anonymous sign-in, add the site's domain to Auth's
  authorised domains, and consider App Check.

## Setting up the rules deploy (owner, once)

1. Google Cloud console, project `planningpoker-6bc64` → **IAM & Admin → Service accounts** →
   **Create service account**, e.g. `github-rules-deploy`.
2. Give it these roles: **Firebase Rules Admin**, **Cloud Datastore Index Admin** and **Service
   Usage Consumer**. If a deploy later fails on a missing permission, the run's log names it;
   **Firebase Admin** is the broader fallback.
3. On the account → **Keys → Add key → Create new key → JSON**. A file downloads.
4. GitHub → the repository → **Settings → Secrets and variables → Actions → New repository
   secret**: name `FIREBASE_SERVICE_ACCOUNT`, value the whole JSON file's contents.
5. Check it: **Actions → Deploy Firestore rules → Run workflow** (ref `main`). It should end with
   "Deploy complete!", and the Firebase console's Rules history gets a new entry.
6. Delete the downloaded key file from the device. If it may have leaked, delete the key on the
   service account and create a new one.
