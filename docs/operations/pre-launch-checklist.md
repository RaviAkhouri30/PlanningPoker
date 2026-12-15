# Pre-launch checklist (before sharing on LinkedIn)

The code side of capacity, performance and security is done (v1.9.0, AIDLC 0010). What's left are
console and billing actions on the real Firebase project (`planningpoker-6bc64`) and one small
code change for App Check. Order matters: **Blaze first** (so you have headroom and alerting),
then **App Check**, then enforce.

Project IDs you'll need: Firebase project `planningpoker-6bc64`, site `www.planningpoker.in`.

---

## 1. Firebase Blaze + a budget alert — 10 min, owner only

Blaze keeps the same free daily quota and only bills above it. The budget alert is what turns a
traffic spike into an email instead of a silent outage or a surprise bill.

- [ ] Firebase console → ⚙ (Project settings) → **Usage and billing** → **Details & settings** →
      **Modify plan** → choose **Blaze**.
- [ ] Link a **Cloud Billing account** (needs a card). Create one if you don't have it.
- [ ] Set a **budget alert**. Either accept the prompt during the upgrade, or:
      Google Cloud console → **Billing** → **Budgets & alerts** → **Create budget** →
      scope to project `planningpoker-6bc64` → amount e.g. **$10/month** → alert thresholds
      **50% / 90% / 100%** → add your email.
- [ ] (Optional but recommended) Firestore console → **Usage** → set it as a bookmark; watch
      reads/writes vs. the daily free quota for the first busy days.

> Why: without Blaze, a few busy sessions exhaust the day's 50k reads / 20k writes and **every
> room stops** until the quota resets (13:30 IST). With Blaze, it keeps working and costs about
> a cent per 10-person session-hour — the budget alert caps the surprise.

---

## 2. App Check — closes the DoS / denial-of-wallet hole

App Check makes Firestore reject any request that doesn't come from your real app, so a script
can't spam your quota. It is **part console, part code**.

Classic reCAPTCHA is **deprecated** in App Check, so use **Fraud Defense (reCAPTCHA Enterprise)**
(ADR-0012). It needs billing (Blaze), which §1 already covers.

### 2a. Create the key and register the provider (owner, console) — 10 min

- [ ] Create a **reCAPTCHA Enterprise key**: Google Cloud console →
      **https://console.cloud.google.com/security/recaptcha** (project `planningpoker-6bc64`) →
      enable the reCAPTCHA Enterprise API if asked → **Create key** → **Website**, add
      `planningpoker.in` and `www.planningpoker.in`, leave "Use checkbox challenge" **off**
      (score-based). Copy the **Key ID** — that's the site key.
- [ ] Firebase console → **Build → App Check** → your web app → **Fraud Defense (reCAPTCHA
      Enterprise)** → paste the Key ID → leave token TTL at 1 hour → **Save**. Status shows
      **Registered**.
- [ ] Put the site key where the app can read it: the CI secret
      **`FIREBASE_APP_CHECK_SITE_KEY`** (the workflow passes it to `write-runtime-config.mjs`),
      and optionally `public/runtime-config.js` locally. The site key is public by design.

### 2b. Wire the provider (code — **done**, ADR-0012)

- [x] Done: `getFirebaseApp` ([firebase-app.ts](../../src/app/core/backends/firebase/firebase-app.ts))
      starts App Check once with `ReCaptchaEnterpriseProvider` when `runtime-config.js` carries
      `appCheckSiteKey`; both gateways route through it, and it's a no-op without a key (so
      `npm start`, the emulators and the Fake backend are untouched). The deploy workflow passes
      the `FIREBASE_APP_CHECK_SITE_KEY` secret to the config writer (1.10.1).
- [x] After you set the key and deploy, confirm the app still loads (reCAPTCHA under the CSP);
      the `strict-dynamic` policy should allow the SDK-injected script (ADR-0012). Done
      2026-11-26 (1.10.1): tokens on every Firestore channel, no CSP errors.

### 2c. Enforce (owner, console) — after 2b is deployed

- [x] Watch **App Check → your app → Metrics** for a day. When nearly all requests show as
      **verified**, click **Enforce** for **Cloud Firestore**. Enforced 2026-11-26; a request
      without a token is refused, one with it succeeds (AIDLC 0011, `04-verification.md`).
- [ ] Optional, later: enforce **Authentication** too once its metrics stay at ~100 % verified.
- [ ] If legitimate traffic were still unverified, enforcing would lock users out — that's why
      you enforce only after the metrics look clean.

---

## 3. Auth authorised domains — 2 min, owner only

- [ ] Firebase console → **Authentication → Settings → Authorized domains** → confirm
      `www.planningpoker.in` (and `planningpoker.in`) are listed. Anonymous sign-in fails on a
      domain that isn't.

---

## 4. Verify the live security headers — after the 1.9.0 deploy

```bash
curl -sI https://www.planningpoker.in/ | grep -iE 'x-frame|content-security|strict-transport|x-content-type|referrer|permissions-policy'
```

- [ ] Expect `X-Frame-Options: DENY`, a `Content-Security-Policy` with `frame-ancestors 'none'`,
      `X-Content-Type-Options: nosniff`, `Strict-Transport-Security`, `Referrer-Policy`,
      `Permissions-Policy`.

---

## 5. Deletion and retention (1.13.0, ADR-0014) — owner only

- [x] Firestore location is **asia-south1 (Mumbai)**, the functions' `REGION` (checked 2026-12-14).
- [ ] Confirm the project is on **Blaze** (§1): functions need it.
- [ ] `npm run deploy:functions`, **then** push `main`: CI deploys the rules and then the site
      (ADR-0013). If the `FIREBASE_SERVICE_ACCOUNT` secret isn't set, CI skips the rules: run
      `npm run deploy:rules` before pushing.
- [ ] Make sure mail to **contact@planningpoker.in** arrives: the privacy policy promises an answer.
- [ ] Create a test room, forget it, and check in the console that nothing is left under `rooms/`.

## 6. Usage limits and the daily pause (1.14.0, ADR-0015) — owner only

- [ ] `npm run deploy:functions`, **then** merge to `main` (CI deploys the rules, then the site).
- [ ] Google Cloud console → IAM: the default compute service account
      (`<project-number>-compute@developer.gserviceaccount.com`) has **Editor**, or at least
      **Firebase Rules Admin** and **Monitoring Viewer**.
- [ ] Logging → Logs Explorer: `resource.type="cloud_run_revision" resource.labels.service_name="watchusage" severity>=ERROR` →
      **Create alert** → your email. Then check that "Usage today" appears in the logs every 5 minutes.
- [ ] Try the pause once: in Firestore create `system/usageWatch` with `command: "pause"`, wait up to
      5 minutes, see "PlanningPoker is paused for today", then set `command: "open"`.
- [ ] Firebase console → App Check → Apps → reCAPTCHA Enterprise: raise the token's time to live
      (for example to 1 day) to need fewer assessments. reCAPTCHA is free up to 10,000 a month.

---

## Later, not blockers

- Azure **Standard + Front Door** (a WAF) if you ever face a volumetric DDoS on the pages.
- **Prerender** the landing page (needs an ADR) to cut the 2.7 s mobile LCP render delay.
- HSTS `includeSubDomains; preload` once every subdomain is HTTPS.
- The AdSense provision (separate plan in
  [`docs/performance/2026-11-25-capacity-and-performance.md`](../performance/2026-11-25-capacity-and-performance.md)).
